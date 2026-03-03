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
  Loader2, Download, RefreshCw, Trash2, Layers, Zap, Clock
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

// Chunk size: 10MB for better reliability on various networks
const CHUNK_SIZE = 10 * 1024 * 1024;
// Number of parallel chunk uploads - balanced for speed and reliability
const PARALLEL_UPLOADS = 5;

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

    // Use chunked upload for files > 50MB
    const useChunked = file.size > 50 * 1024 * 1024;
    setIsChunkedUpload(useChunked);

    setFile(file);
    setUploadResult(null);
    setUploadStatus('');
    setUploadSpeed(0);
    toast.success(`File selected: ${file.name} ${useChunked ? '(will use fast chunked upload)' : ''}`);
  };

  // Standard upload for smaller files
  const handleStandardUpload = async () => {
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post(
        `${API}/tenant/${tenantId}/upload`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        }
      );

      setUploadResult(response.data);
      setQualityData(response.data);
      toast.success(`Successfully uploaded ${response.data.total_records.toLocaleString()} records!`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    }
  };

  // Fast parallel chunked upload for large files
  const handleChunkedUpload = async () => {
    const chunks = Math.ceil(file.size / CHUNK_SIZE);
    setTotalChunks(chunks);
    setChunksUploaded(0);
    bytesUploaded.current = 0;
    uploadStartTime.current = Date.now();
    
    try {
      // Step 1: Initialize upload session
      setUploadStatus('Initializing fast upload...');
      const initResponse = await axios.post(`${API}/tenant/${tenantId}/upload/init`, {
        filename: file.name,
        total_chunks: chunks,
        total_size: file.size
      });
      
      const uploadId = initResponse.data.upload_id;
      setUploadStatus(`Upload session created. Starting parallel upload...`);

      // Step 2: Upload chunks in parallel batches with retry logic
      const uploadChunk = async (chunkIndex, retries = 3) => {
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);
        const chunkSize = end - start;
        
        const formData = new FormData();
        formData.append('file', chunk, `chunk_${chunkIndex}`);
        
        for (let attempt = 1; attempt <= retries; attempt++) {
          try {
            await axios.post(
              `${API}/tenant/${tenantId}/upload/chunk/${uploadId}/${chunkIndex}`,
              formData,
              { 
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 120000 // 2 minute timeout per chunk
              }
            );
            
            // Update progress
            bytesUploaded.current += chunkSize;
            const elapsed = (Date.now() - uploadStartTime.current) / 1000;
            const speed = bytesUploaded.current / elapsed / (1024 * 1024); // MB/s
            setUploadSpeed(speed);
            
            setChunksUploaded(prev => {
              const newCount = prev + 1;
              const progress = Math.round((newCount / chunks) * 90);
              setUploadProgress(progress);
              setUploadStatus(`Uploading chunk ${newCount}/${chunks} (${speed.toFixed(1)} MB/s)`);
              return newCount;
            });
            return; // Success, exit the retry loop
          } catch (error) {
            if (attempt === retries) {
              throw new Error(`Chunk ${chunkIndex} failed after ${retries} attempts: ${error.message}`);
            }
            // Wait before retry (exponential backoff)
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            setUploadStatus(`Retrying chunk ${chunkIndex + 1}/${chunks} (attempt ${attempt + 1}/${retries})...`);
          }
        }
      };

      // Process chunks in parallel batches
      for (let i = 0; i < chunks; i += PARALLEL_UPLOADS) {
        const batch = [];
        for (let j = 0; j < PARALLEL_UPLOADS && i + j < chunks; j++) {
          batch.push(uploadChunk(i + j));
        }
        await Promise.all(batch);
      }

      // Step 3: Complete upload and process file
      setUploadStatus('Processing file...');
      setUploadProgress(95);
      
      const completeResponse = await axios.post(`${API}/tenant/${tenantId}/upload/complete`, {
        upload_id: uploadId,
        filename: file.name
      });

      setUploadProgress(100);
      setUploadResult(completeResponse.data);
      setQualityData(completeResponse.data);
      
      const totalTime = ((Date.now() - uploadStartTime.current) / 1000).toFixed(1);
      setUploadStatus(`Upload complete! (${totalTime}s)`);
      toast.success(`Successfully uploaded ${completeResponse.data.total_records.toLocaleString()} records in ${totalTime}s!`);
      
    } catch (error) {
      setUploadStatus('Upload failed');
      toast.error(error.response?.data?.detail || 'Chunked upload failed');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    if (isChunkedUpload) {
      await handleChunkedUpload();
    } else {
      await handleStandardUpload();
    }

    setUploading(false);
  };

  const fetchQualityData = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/data-quality`);
      setQualityData(response.data);
    } catch (error) {
      console.error('Failed to fetch quality data');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const estimateUploadTime = () => {
    if (!file || !isChunkedUpload) return null;
    // Estimate based on 3 MB/s average speed with parallel uploads
    const estimatedSpeed = 3 * PARALLEL_UPLOADS; // ~15 MB/s with 5 parallel
    const seconds = file.size / (1024 * 1024) / estimatedSpeed;
    if (seconds < 60) return `~${Math.ceil(seconds)}s`;
    return `~${Math.ceil(seconds / 60)}m`;
  };

  return (
    <div className="space-y-6" data-testid="data-upload-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">{t('dataUpload')}</h1>
          <p className="text-slate-400 mt-1">Upload your sales data to get started</p>
        </div>
        <Button variant="outline" onClick={fetchQualityData} className="border-slate-700 text-white">
          <RefreshCw className="w-4 h-4 mr-2" />Refresh Quality
        </Button>
      </div>

      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="upload" className="data-[state=active]:bg-cyan-600">
            <Upload className="w-4 h-4 mr-2" />Upload File
          </TabsTrigger>
          <TabsTrigger value="quality" className="data-[state=active]:bg-cyan-600">
            <Database className="w-4 h-4 mr-2" />Data Quality
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="space-y-6">
          {/* Upload Section */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-cyan-400" />
                Upload File
              </CardTitle>
              <CardDescription>Drag & drop or click to select (supports large files up to 500MB)</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Drop Zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${
                  dragOver ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-700 hover:border-slate-600'
                }`}
              >
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-input"
                />
                <label htmlFor="file-input" className="cursor-pointer">
                  <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                  <p className="text-white font-medium">Click or drag file to upload</p>
                  <p className="text-slate-500 text-sm mt-1">CSV or Excel • Max 500MB</p>
                  <p className="text-slate-500 text-sm">Large files (50MB+) use chunked upload automatically</p>
                </label>
              </div>

              {/* File Info */}
              {file && (
                <div className="mt-4 p-4 bg-slate-800 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="w-10 h-10 text-cyan-400" />
                      <div>
                        <p className="text-white font-medium">{file.name}</p>
                        <p className="text-slate-400 text-sm">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => { setFile(null); setUploadResult(null); setUploadProgress(0); }}
                      className="text-slate-400 hover:text-white"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {isChunkedUpload && (
                    <Alert className="mt-3 bg-cyan-950/30 border-cyan-500/30">
                      <Zap className="h-4 w-4 text-cyan-500" />
                      <AlertDescription className="text-cyan-300">
                        <strong>Fast upload enabled</strong> - Using parallel chunked upload for reliability and speed.
                        {estimateUploadTime() && (
                          <span className="ml-2 text-cyan-400">
                            <Clock className="w-3 h-3 inline mr-1" />
                            Estimated time: {estimateUploadTime()}
                          </span>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}

              {/* Upload Progress */}
              {uploading && (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-sm">{uploadStatus}</span>
                    <span className="text-cyan-400 font-mono">{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="h-3" />
                  {isChunkedUpload && uploadSpeed > 0 && (
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Chunks: {chunksUploaded}/{totalChunks}</span>
                      <span className="text-cyan-400 font-mono">{uploadSpeed.toFixed(1)} MB/s</span>
                    </div>
                  )}
                  <p className="text-amber-400 text-sm">
                    <AlertCircle className="w-4 h-4 inline mr-1" />
                    Chunked upload in progress - do not close this page
                  </p>
                </div>
              )}

              {/* Upload Button */}
              <Button
                onClick={handleUpload}
                disabled={!file || uploading}
                className="w-full mt-4 bg-cyan-600 hover:bg-cyan-500 font-semibold py-5"
              >
                {uploading ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{uploadStatus || 'Uploading...'}</>
                ) : (
                  <><Upload className="mr-2 h-4 w-4" />Upload Data</>
                )}
              </Button>

              {/* Upload Result */}
              {uploadResult && (
                <Alert className="mt-4 bg-emerald-950/30 border-emerald-500/30">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                  <AlertDescription className="text-emerald-300">
                    Successfully uploaded {uploadResult.total_records?.toLocaleString()} records!
                    {uploadResult.quality_score && (
                      <span className="ml-2">Quality Score: {(uploadResult.quality_score * 100).toFixed(0)}%</span>
                    )}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Expected Format */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Expected Data Format</CardTitle>
              <CardDescription>Your file should have these columns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {expectedColumns.map(col => (
                  <span key={col} className="px-3 py-1 bg-slate-800 text-slate-300 rounded-full text-sm">
                    {col}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quality">
          {qualityData ? (
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Data Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Total Records</span>
                    <span className="text-white font-bold">{qualityData.total_records?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Quality Score</span>
                    <span className={`font-bold ${qualityData.quality_score >= 0.8 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {(qualityData.quality_score * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Missing Data</span>
                    <span className="text-white">{qualityData.missing_percentage?.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Duplicates</span>
                    <span className="text-white">{qualityData.duplicates}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Data Range</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {qualityData.date_range && (
                    <>
                      <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                        <span className="text-slate-400">Start</span>
                        <span className="text-white">{qualityData.date_range.start_year}/{qualityData.date_range.start_month}</span>
                      </div>
                      <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                        <span className="text-slate-400">End</span>
                        <span className="text-white">{qualityData.date_range.end_year}/{qualityData.date_range.end_month}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Columns Detected</span>
                    <span className="text-white">{qualityData.columns?.length || 0}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="py-12 text-center">
                <Database className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No data uploaded yet. Upload a file to see quality metrics.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
