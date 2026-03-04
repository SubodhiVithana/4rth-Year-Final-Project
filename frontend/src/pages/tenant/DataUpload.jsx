import { useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { 
  Upload, FileSpreadsheet, CheckCircle, XCircle, AlertCircle, Database,
  Loader2, Download, RefreshCw, Trash2, Layers, Zap, Clock, RotateCcw
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

// Chunk size: 5MB for faster uploads (balance between speed and reliability)
const CHUNK_SIZE = 5 * 1024 * 1024;

export default function DataUpload() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState(null);
  const [qualityData, setQualityData] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [isChunkedUpload, setIsChunkedUpload] = useState(false);
  const [uploadSpeed, setUploadSpeed] = useState(0);
  const [chunksUploaded, setChunksUploaded] = useState(0);
  const [totalChunks, setTotalChunks] = useState(0);
  const uploadStartTime = useRef(null);
  const bytesUploaded = useRef(0);
  const abortController = useRef(null);
  const lastUploadSession = useRef(null); // Store session for resume capability
  const lastFailedChunk = useRef(null); // Track failed chunk for retry

  // Expected columns based on user's dataset
  const expectedColumns = [
    'Zone', 'Dealcode', 'DebCode', 'Debname', 'Region', 'Brand',
    'Itemcode', 'ItemName', 'Year', 'Month', 'Sales_Qty', 'Returns_Q', 'Net_Sales_Qty'
  ];

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      validateAndSetFile(droppedFile);
    }
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (file) => {
    const validTypes = ['.csv', '.xlsx', '.xls'];
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    
    if (!validTypes.includes(fileExt)) {
      toast.error('Invalid file type. Please upload CSV or Excel file.');
      return;
    }

    const maxSize = 500 * 1024 * 1024; // 500MB for chunked upload
    if (file.size > maxSize) {
      toast.error('File too large. Maximum size is 500MB.');
      return;
    }

    // Use chunked upload for files > 20MB
    const useChunked = file.size > 20 * 1024 * 1024;
    setIsChunkedUpload(useChunked);
    setFile(file);
    setUploadResult(null);
    setQualityData(null);
    setUploadProgress(0);
    setUploadStatus('');
    toast.success(`File selected: ${file.name} ${useChunked ? '(will use chunked upload)' : ''}`);
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadResult(null);
    abortController.current = new AbortController();

    try {
      if (isChunkedUpload) {
        await handleChunkedUpload();
      } else {
        await handleSimpleUpload();
      }
    } catch (error) {
      if (error.name === 'AbortError' || error.message?.includes('aborted')) {
        toast.error('Upload cancelled');
        setUploadStatus('Upload cancelled');
      } else {
        console.error('Upload error:', error);
        const errorMsg = error.response?.data?.detail || error.message || 'Upload failed';
        toast.error(errorMsg);
        setUploadStatus(`Error: ${errorMsg}. Click "Upload Dataset" to retry.`);
      }
      // Don't reset progress - keep the file selected so user can retry
      setUploadProgress(0);
    } finally {
      setUploading(false);
      abortController.current = null;
    }
  };

  // Sequential chunked upload with resume capability
  const handleChunkedUpload = async (resumeFromChunk = 0, existingUploadId = null) => {
    const chunks = Math.ceil(file.size / CHUNK_SIZE);
    setTotalChunks(chunks);
    
    // If resuming, restore progress
    if (resumeFromChunk > 0) {
      setChunksUploaded(resumeFromChunk);
      bytesUploaded.current = resumeFromChunk * CHUNK_SIZE;
    } else {
      setChunksUploaded(0);
      bytesUploaded.current = 0;
    }
    uploadStartTime.current = Date.now();
    
    let uploadId = existingUploadId;
    
    try {
      // Step 1: Initialize upload session (skip if resuming)
      if (!uploadId) {
        setUploadStatus('Initializing upload session...');
        setUploadProgress(2);
        
        const initResponse = await axios.post(
          `${API}/tenant/${tenantId}/upload/init`,
          {
            filename: file.name,
            total_chunks: chunks,
            total_size: file.size
          },
          { timeout: 60000 }
        );
        
        uploadId = initResponse.data.upload_id;
        lastUploadSession.current = { uploadId, filename: file.name, chunks };
      }
      
      setUploadStatus(`Uploading (${chunks} chunks)...`);
      setUploadProgress(5);

      // Step 2: Upload chunks ONE BY ONE with robust retry
      for (let chunkIndex = resumeFromChunk; chunkIndex < chunks; chunkIndex++) {
        // Check if cancelled
        if (abortController.current?.signal.aborted) {
          throw new Error('Upload aborted');
        }
        
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);
        const chunkSize = end - start;
        
        // Robust retry logic - 7 attempts with exponential backoff
        let success = false;
        let lastError = null;
        const maxRetries = 7;
        
        for (let attempt = 1; attempt <= maxRetries && !success; attempt++) {
          try {
            // Create fresh FormData for each attempt
            const formData = new FormData();
            formData.append('file', chunk, `chunk_${chunkIndex}`);
            
            // Use fetch API for more reliable uploads on slow networks
            const response = await fetch(
              `${API}/tenant/${tenantId}/upload/chunk/${uploadId}/${chunkIndex}`,
              {
                method: 'POST',
                body: formData,
                headers: {
                  'Authorization': `Bearer ${localStorage.getItem('b2b_token')}`
                },
                signal: abortController.current?.signal
              }
            );
            
            if (!response.ok) {
              const errorText = await response.text();
              throw new Error(`Server error: ${response.status} - ${errorText}`);
            }
            
            success = true;
            
            // Update progress
            bytesUploaded.current += chunkSize;
            const elapsed = (Date.now() - uploadStartTime.current) / 1000;
            const speed = elapsed > 0 ? bytesUploaded.current / elapsed / (1024 * 1024) : 0;
            setUploadSpeed(speed);
            
            const newCount = chunkIndex + 1;
            setChunksUploaded(newCount);
            const progress = 5 + Math.round((newCount / chunks) * 85);
            setUploadProgress(progress);
            
            // Estimate remaining time
            const remainingBytes = file.size - bytesUploaded.current;
            const eta = speed > 0 ? Math.ceil(remainingBytes / (speed * 1024 * 1024)) : 0;
            const etaStr = eta > 60 ? `${Math.ceil(eta/60)}m` : `${eta}s`;
            
            setUploadStatus(`Uploaded ${newCount}/${chunks} chunks (${speed.toFixed(1)} MB/s) - ETA: ${etaStr}`);
            
          } catch (error) {
            lastError = error;
            console.error(`Chunk ${chunkIndex + 1} attempt ${attempt} failed:`, error.message);
            
            if (attempt < maxRetries) {
              // Exponential backoff: 2s, 4s, 8s, 16s, 32s, 64s
              const waitTime = Math.min(2000 * Math.pow(2, attempt - 1), 64000);
              setUploadStatus(`Chunk ${chunkIndex + 1} failed. Retrying in ${Math.ceil(waitTime/1000)}s (attempt ${attempt + 1}/${maxRetries})...`);
              await new Promise(resolve => setTimeout(resolve, waitTime));
            }
          }
        }
        
        if (!success) {
          // Save state for potential resume
          lastFailedChunk.current = chunkIndex;
          lastUploadSession.current = { uploadId, filename: file.name, chunks };
          
          const errorMsg = lastError?.message || 'Network error';
          setUploadStatus(`Failed at chunk ${chunkIndex + 1}/${chunks}. Click "Resume Upload" to continue.`);
          toast.error(`Upload paused at chunk ${chunkIndex + 1}. You can resume from here.`);
          setUploading(false);
          return; // Exit without throwing
        }
      }

      // Step 3: Complete upload and process file
      setUploadStatus('Processing file... (this may take a while for large files)');
      setUploadProgress(92);
      
      const completeResponse = await axios.post(
        `${API}/tenant/${tenantId}/upload/complete`,
        {
          upload_id: uploadId,
          filename: file.name
        },
        { timeout: 900000 } // 15 minute timeout for processing large files
      );

      setUploadProgress(100);
      setUploadResult(completeResponse.data);
      setUploadStatus('Upload complete!');
      lastUploadSession.current = null;
      lastFailedChunk.current = null;
      toast.success(`Successfully uploaded ${completeResponse.data.total_records?.toLocaleString() || 'all'} records!`);
      
      // Auto-refresh quality data
      fetchQualityData();
      
    } catch (error) {
      throw error;
    }
  };

  // Resume upload from failed chunk
  const handleResumeUpload = async () => {
    if (!lastUploadSession.current || lastFailedChunk.current === null) {
      toast.error('No upload session to resume');
      return;
    }
    
    setUploading(true);
    abortController.current = new AbortController();
    
    try {
      await handleChunkedUpload(
        lastFailedChunk.current,
        lastUploadSession.current.uploadId
      );
    } catch (error) {
      console.error('Resume upload error:', error);
      toast.error('Failed to resume upload');
    } finally {
      setUploading(false);
      abortController.current = null;
    }
  };

  // Simple upload for smaller files
  const handleSimpleUpload = async () => {
    setUploadStatus('Uploading file...');
    
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(
      `${API}/tenant/${tenantId}/upload`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000, // 5 minute timeout
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded / progressEvent.total) * 90);
          setUploadProgress(progress);
          setUploadStatus(`Uploading: ${Math.round(progressEvent.loaded / 1024 / 1024)}MB / ${Math.round(progressEvent.total / 1024 / 1024)}MB`);
        }
      }
    );

    setUploadProgress(100);
    setUploadResult(response.data);
    setUploadStatus('Upload complete!');
    toast.success(`Successfully uploaded ${response.data.records_processed?.toLocaleString() || 'all'} records!`);
    fetchQualityData();
  };

  const cancelUpload = () => {
    if (abortController.current) {
      abortController.current.abort();
    }
  };

  const fetchQualityData = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/data-quality`);
      setQualityData(response.data);
    } catch (error) {
      console.error('Failed to fetch quality data:', error);
    }
  };

  const handleDeleteData = async () => {
    if (!confirm('Are you sure you want to delete all uploaded data? This cannot be undone.')) {
      return;
    }

    try {
      await axios.delete(`${API}/tenant/${tenantId}/data`);
      setUploadResult(null);
      setQualityData(null);
      setFile(null);
      toast.success('All data deleted successfully');
    } catch (error) {
      toast.error('Failed to delete data');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };

  const getEstimatedTime = () => {
    if (!file) return '';
    // Estimate based on 1.5 MB/s average speed for better UX
    const estimatedSpeed = 1.5;
    const seconds = file.size / (1024 * 1024) / estimatedSpeed;
    if (seconds < 60) return `~${Math.ceil(seconds)}s`;
    if (seconds < 3600) return `~${Math.ceil(seconds / 60)}m`;
    return `~${(seconds / 3600).toFixed(1)}h`;
  };

  // Check if we can resume an upload
  const canResume = lastUploadSession.current && lastFailedChunk.current !== null && !uploading;

  return (
    <div className="space-y-6" data-testid="data-upload-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Data Upload</h1>
          <p className="text-slate-400 mt-1">Upload and manage your sales data</p>
        </div>
        {qualityData && (
          <Button 
            variant="outline" 
            className="border-red-500/50 text-red-400 hover:bg-red-500/10"
            onClick={handleDeleteData}
            data-testid="delete-data-btn"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete All Data
          </Button>
        )}
      </div>

      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="upload" className="data-[state=active]:bg-cyan-600">
            <Upload className="w-4 h-4 mr-2" />Upload
          </TabsTrigger>
          <TabsTrigger value="quality" className="data-[state=active]:bg-cyan-600">
            <Database className="w-4 h-4 mr-2" />Data Quality
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          {/* Upload Zone */}
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-8">
              <div
                className={`border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer
                  ${dragOver ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-700 hover:border-slate-600'}
                  ${uploading ? 'pointer-events-none opacity-50' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => !uploading && document.getElementById('file-input').click()}
                data-testid="upload-dropzone"
              >
                <input
                  id="file-input"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                  disabled={uploading}
                />
                <Upload className="w-12 h-12 mx-auto text-slate-500 mb-4" />
                <p className="text-white text-lg mb-2">Click or drag file to upload</p>
                <p className="text-slate-500 text-sm">CSV or Excel • Max 500MB</p>
                <p className="text-slate-500 text-sm">Large files (20MB+) use chunked upload automatically</p>
              </div>

              {/* Selected File Info */}
              {file && (
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between p-4 bg-slate-800 rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="w-8 h-8 text-cyan-500" />
                      <div>
                        <p className="text-white font-medium">{file.name}</p>
                        <p className="text-slate-400 text-sm">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    {!uploading && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); setFile(null); }}
                        className="text-slate-400 hover:text-white"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>

                  {/* Upload Mode Indicator */}
                  {isChunkedUpload && (
                    <div className="flex items-center gap-2 p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg">
                      <Zap className="w-5 h-5 text-cyan-500" />
                      <span className="text-cyan-400 text-sm">
                        <strong>Chunked upload enabled</strong> - Reliable upload for large files.
                        <Clock className="w-4 h-4 inline ml-2" /> Estimated time: {getEstimatedTime()}
                      </span>
                    </div>
                  )}

                  {/* Upload Progress */}
                  {uploading && (
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">{uploadStatus}</span>
                        <span className="text-cyan-400">{uploadProgress}%</span>
                      </div>
                      <Progress value={uploadProgress} className="h-3" />
                      <div className="flex items-center justify-between">
                        <p className="text-amber-400 text-sm flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Chunked upload in progress - do not close this page
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={cancelUpload}
                          className="text-red-400 border-red-500/50 hover:bg-red-500/10"
                        >
                          Cancel
                        </Button>
                      </div>
                      {isChunkedUpload && totalChunks > 0 && (
                        <div className="p-3 bg-slate-800 rounded-lg">
                          <div className="flex items-center gap-2 text-slate-300 text-sm">
                            <Loader2 className="w-4 h-4 animate-spin text-cyan-500" />
                            <span>Chunk {chunksUploaded}/{totalChunks} • Speed: {uploadSpeed.toFixed(1)} MB/s</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Upload Button */}
                  {!uploading && !uploadResult && (
                    <div className="space-y-3">
                      <Button
                        onClick={handleUpload}
                        className="w-full bg-cyan-600 hover:bg-cyan-500 py-6 text-lg"
                        data-testid="upload-btn"
                      >
                        <Upload className="w-5 h-5 mr-2" />
                        Upload Dataset
                      </Button>
                      
                      {/* Resume Button - shown when a previous upload failed */}
                      {canResume && (
                        <Button
                          onClick={handleResumeUpload}
                          className="w-full bg-amber-600 hover:bg-amber-500 py-4"
                          data-testid="resume-upload-btn"
                        >
                          <RotateCcw className="w-5 h-5 mr-2" />
                          Resume Upload (from chunk {lastFailedChunk.current + 1}/{totalChunks})
                        </Button>
                      )}
                    </div>
                  )}

                  {/* Upload Result */}
                  {uploadResult && (
                    <Alert className="bg-emerald-500/10 border-emerald-500/30">
                      <CheckCircle className="h-5 w-5 text-emerald-500" />
                      <AlertDescription className="text-emerald-300">
                        <strong>Upload successful!</strong>
                        <br />
                        Processed {(uploadResult.total_records || uploadResult.records_processed)?.toLocaleString() || 'all'} records
                        {uploadResult.duplicates > 0 && (
                          <span className="text-amber-400"> ({uploadResult.duplicates} duplicates detected)</span>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Expected Format */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-cyan-500" />
                Expected Data Format
              </CardTitle>
              <CardDescription>Your file should have these columns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {expectedColumns.map((col, i) => (
                  <span 
                    key={i}
                    className="px-3 py-1 bg-slate-800 text-slate-300 rounded-full text-sm"
                  >
                    {col}
                  </span>
                ))}
              </div>
              <p className="text-slate-500 text-sm mt-4">
                Additional columns will be preserved but may not be used in analytics.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quality" className="space-y-6">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white">Data Quality Analysis</CardTitle>
                <CardDescription>Overview of your uploaded data</CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={fetchQualityData}
                className="border-slate-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              {qualityData ? (
                <div className="space-y-6">
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-800 rounded-lg text-center">
                      <p className="text-3xl font-bold text-cyan-500">{qualityData.total_records?.toLocaleString() || 0}</p>
                      <p className="text-slate-400 text-sm">Total Records</p>
                    </div>
                    <div className="p-4 bg-slate-800 rounded-lg text-center">
                      <p className="text-3xl font-bold text-emerald-500">{qualityData.unique_dealers || 0}</p>
                      <p className="text-slate-400 text-sm">Unique Dealers</p>
                    </div>
                    <div className="p-4 bg-slate-800 rounded-lg text-center">
                      <p className="text-3xl font-bold text-amber-500">{qualityData.unique_products || 0}</p>
                      <p className="text-slate-400 text-sm">Unique Products</p>
                    </div>
                    <div className="p-4 bg-slate-800 rounded-lg text-center">
                      <p className="text-3xl font-bold text-purple-500">{qualityData.date_range || 'N/A'}</p>
                      <p className="text-slate-400 text-sm">Date Range</p>
                    </div>
                  </div>

                  {/* Quality Score */}
                  {qualityData.quality_score !== undefined && (
                    <div className="p-4 bg-slate-800 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium">Data Quality Score</span>
                        <span className={`font-bold ${
                          qualityData.quality_score >= 80 ? 'text-emerald-500' :
                          qualityData.quality_score >= 60 ? 'text-amber-500' : 'text-red-500'
                        }`}>
                          {qualityData.quality_score}%
                        </span>
                      </div>
                      <Progress value={qualityData.quality_score} className="h-2" />
                    </div>
                  )}

                  {/* Issues */}
                  {qualityData.issues?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-white font-medium">Data Issues</p>
                      {qualityData.issues.map((issue, i) => (
                        <Alert key={i} className="bg-amber-500/10 border-amber-500/30">
                          <AlertCircle className="h-4 w-4 text-amber-500" />
                          <AlertDescription className="text-amber-300">{issue}</AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400">
                  <Database className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No data uploaded yet</p>
                  <p className="text-sm">Upload a dataset to see quality analysis</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
