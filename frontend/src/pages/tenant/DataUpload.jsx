import { useState, useCallback, useRef, useEffect } from 'react';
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
import pako from 'pako';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

// ============================================
// UPLOAD OPTIMIZATION SETTINGS - MAXIMUM SPEED
// ============================================
// 1. CHUNKED UPLOADS: 5MB chunks (more chunks = better parallelization)
const CHUNK_SIZE = 5 * 1024 * 1024;
// 2. THRESHOLD: Files > 30MB use chunked upload
const CHUNK_THRESHOLD = 30 * 1024 * 1024;
// 3. PARALLELIZATION: Upload 6 chunks simultaneously (maximum speed)
const PARALLEL_UPLOADS = 6;
// 4. COMPRESSION: Disabled for reliability
const ENABLE_COMPRESSION = false;
// 5. RESUMABLE: Track uploaded chunks for resume capability
const ENABLE_RESUMABLE = true;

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
  const [chunksUploaded, setChunksUploaded] = useState(0);
  const [totalChunks, setTotalChunks] = useState(0);
  const [compressionRatio, setCompressionRatio] = useState(null);
  const [uploadSpeed, setUploadSpeed] = useState(null);
  const [canResume, setCanResume] = useState(false);
  const [resumeData, setResumeData] = useState(null);
  const abortController = useRef(null);
  const uploadStartTime = useRef(null);
  const bytesUploaded = useRef(0);
  const uploadedChunksSet = useRef(new Set());

  // Check for resumable upload on mount
  useEffect(() => {
    const savedUpload = localStorage.getItem(`upload_${tenantId}`);
    if (savedUpload) {
      try {
        const data = JSON.parse(savedUpload);
        // Check if upload is less than 1 hour old
        if (Date.now() - data.timestamp < 3600000) {
          setCanResume(true);
          setResumeData(data);
        } else {
          localStorage.removeItem(`upload_${tenantId}`);
        }
      } catch (e) {
        localStorage.removeItem(`upload_${tenantId}`);
      }
    }
  }, [tenantId]);

  // Save upload state for resume
  const saveUploadState = (uploadId, filename, completedChunks, totalChunksCount, isCompressed) => {
    if (ENABLE_RESUMABLE) {
      const state = {
        uploadId,
        filename,
        completedChunks: Array.from(completedChunks),
        totalChunks: totalChunksCount,
        compressed: isCompressed,
        timestamp: Date.now()
      };
      localStorage.setItem(`upload_${tenantId}`, JSON.stringify(state));
    }
  };

  // Clear saved upload state
  const clearUploadState = () => {
    localStorage.removeItem(`upload_${tenantId}`);
    setCanResume(false);
    setResumeData(null);
    uploadedChunksSet.current.clear();
  };

  // Fetch data quality
  const fetchQualityData = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/data-quality`);
      setQualityData(response.data);
    } catch (error) {
      console.error('Failed to fetch quality data');
    }
  };

  useEffect(() => {
    fetchQualityData();
  }, [tenantId]);

  // Compress file using gzip (works great for CSV - 70-80% compression)
  const compressFile = async (fileData) => {
    return new Promise((resolve, reject) => {
      try {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const uint8Array = new Uint8Array(e.target.result);
            const compressed = pako.gzip(uint8Array);
            const originalSize = uint8Array.length;
            const compressedSize = compressed.length;
            const ratio = ((originalSize - compressedSize) / originalSize * 100).toFixed(1);
            setCompressionRatio(ratio);
            resolve({ data: compressed, originalSize, compressedSize });
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(fileData);
      } catch (err) {
        reject(err);
      }
    });
  };

  // Update upload speed
  const updateUploadSpeed = (bytesNow) => {
    bytesUploaded.current = bytesNow;
    if (uploadStartTime.current) {
      const elapsed = (Date.now() - uploadStartTime.current) / 1000;
      if (elapsed > 0) {
        const speed = bytesUploaded.current / elapsed;
        setUploadSpeed(speed);
      }
    }
  };

  // Upload a single chunk with retry
  const uploadChunkWithRetry = async (chunk, uploadId, chunkIndex, totalChunksCount) => {
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      attempts++;
      try {
        if (abortController.current?.signal.aborted) {
          throw new Error('Upload aborted');
        }
        
        const formData = new FormData();
        formData.append('file', chunk, `chunk_${chunkIndex}`);
        
        await axios.post(
          `${API}/tenant/${tenantId}/upload/chunk/${uploadId}/${chunkIndex}`,
          formData,
          {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 300000, // 5 minutes per chunk
            signal: abortController.current?.signal
          }
        );
        
        return { success: true, chunkIndex };
      } catch (error) {
        if (abortController.current?.signal.aborted) {
          throw new Error('Upload aborted');
        }
        
        const isServerError = error.response?.status === 502 || 
                              error.response?.status === 504 || 
                              error.code === 'ECONNABORTED';
        
        if (isServerError && attempts < maxAttempts) {
          const waitTime = Math.min(2000 * attempts, 15000);
          await new Promise(resolve => setTimeout(resolve, waitTime));
        } else if (attempts >= maxAttempts) {
          throw new Error(`Failed chunk ${chunkIndex} after ${attempts} attempts`);
        } else {
          throw error;
        }
      }
    }
  };

  // Parallel chunk upload with concurrency control and resumability
  const uploadChunksInParallel = async (chunks, uploadId, filename, isCompressed, skipChunks = new Set()) => {
    const results = [];
    // Filter out already uploaded chunks (for resume)
    const queue = chunks.filter(c => !skipChunks.has(c.index));
    let completed = skipChunks.size;
    const totalChunksCount = chunks.length;
    
    // Update initial progress if resuming
    if (skipChunks.size > 0) {
      setUploadStatus(`Resuming: ${skipChunks.size} chunks already uploaded`);
      setChunksUploaded(completed);
      const progress = 5 + Math.round((completed / totalChunksCount) * 85);
      setUploadProgress(progress);
    }
    
    // Process chunks in batches
    const processBatch = async () => {
      const batch = [];
      
      // Take up to PARALLEL_UPLOADS chunks from queue
      while (queue.length > 0 && batch.length < PARALLEL_UPLOADS) {
        batch.push(queue.shift());
      }
      
      if (batch.length === 0) return;
      
      // Upload batch in parallel
      const batchPromises = batch.map(async ({ chunk, index }) => {
        const result = await uploadChunkWithRetry(chunk, uploadId, index, totalChunksCount);
        completed++;
        
        // Track completed chunk for resume
        uploadedChunksSet.current.add(index);
        saveUploadState(uploadId, filename, uploadedChunksSet.current, totalChunksCount, isCompressed);
        
        // Update progress
        const progress = 5 + Math.round((completed / totalChunksCount) * 85);
        setUploadProgress(progress);
        setChunksUploaded(completed);
        updateUploadSpeed(completed * CHUNK_SIZE);
        setUploadStatus(`Uploading: ${completed}/${totalChunksCount} chunks (${PARALLEL_UPLOADS}x parallel)`);
        
        return result;
      });
      
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
      
      // Process next batch
      if (queue.length > 0) {
        await processBatch();
      }
    };
    
    await processBatch();
    return results;
  };

  const handleFileSelect = useCallback((e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Accept CSV and Excel files
      const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
      const isValidType = validTypes.includes(selectedFile.type) || 
                         selectedFile.name.endsWith('.csv') || 
                         selectedFile.name.endsWith('.xlsx') ||
                         selectedFile.name.endsWith('.xls');
      
      if (!isValidType) {
        toast.error('Please select a CSV or Excel file');
        return;
      }
      
      setFile(selectedFile);
      setUploadResult(null);
      setUploadProgress(0);
      setUploadStatus('');
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
      const isValidType = validTypes.includes(droppedFile.type) || 
                         droppedFile.name.endsWith('.csv') || 
                         droppedFile.name.endsWith('.xlsx') ||
                         droppedFile.name.endsWith('.xls');
      
      if (!isValidType) {
        toast.error('Please select a CSV or Excel file');
        return;
      }
      
      setFile(droppedFile);
      setUploadResult(null);
      setUploadProgress(0);
      setUploadStatus('');
    }
  }, []);

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  // Main upload handler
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
      // Use chunked upload for files larger than 50MB
      if (file.size > CHUNK_THRESHOLD) {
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
        setUploadStatus(`Error: ${errorMsg}`);
      }
      setUploadProgress(0);
    } finally {
      setUploading(false);
      abortController.current = null;
    }
  };

  // Simple upload for files under 50MB
  const handleSimpleUpload = async () => {
    setUploadStatus('Uploading file...');
    
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(
      `${API}/tenant/${tenantId}/upload`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000, // 10 minute timeout
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded / progressEvent.total) * 90);
          setUploadProgress(progress);
          const uploadedMB = (progressEvent.loaded / 1024 / 1024).toFixed(1);
          const totalMB = (progressEvent.total / 1024 / 1024).toFixed(1);
          setUploadStatus(`Uploading: ${uploadedMB}MB / ${totalMB}MB`);
        },
        signal: abortController.current?.signal
      }
    );

    setUploadProgress(95);
    setUploadStatus('Processing data...');
    
    // Small delay for processing indication
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setUploadProgress(100);
    setUploadResult(response.data);
    setUploadStatus('Upload complete!');
    toast.success(`Successfully uploaded ${response.data.total_records?.toLocaleString() || 'all'} records!`);
    fetchQualityData();
  };

  // Chunked upload for large files (50MB+) with compression and parallel uploads
  const handleChunkedUpload = async () => {
    uploadStartTime.current = Date.now();
    bytesUploaded.current = 0;
    uploadedChunksSet.current.clear();
    
    let dataToUpload = file;
    let isCompressed = false;
    let originalSize = file.size;
    
    // Step 0: Compress CSV files (can reduce size by 70-80%)
    if (ENABLE_COMPRESSION && (file.name.endsWith('.csv') || file.type === 'text/csv')) {
      try {
        setUploadStatus('Compressing file for faster upload...');
        setUploadProgress(1);
        
        const compressed = await compressFile(file);
        const blob = new Blob([compressed.data], { type: 'application/gzip' });
        dataToUpload = new File([blob], file.name + '.gz', { type: 'application/gzip' });
        isCompressed = true;
        
        const savedMB = ((compressed.originalSize - compressed.compressedSize) / 1024 / 1024).toFixed(1);
        const ratio = compressionRatio || ((compressed.originalSize - compressed.compressedSize) / compressed.originalSize * 100).toFixed(1);
        setUploadStatus(`Compressed: ${ratio}% smaller (saved ${savedMB}MB)`);
        toast.success(`File compressed by ${ratio}% - Upload will be ${ratio}% faster!`);
        
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.log('Compression failed, using original file:', error);
        toast.info('Using uncompressed upload');
        dataToUpload = file;
        isCompressed = false;
      }
    }
    
    const totalChunksCount = Math.ceil(dataToUpload.size / CHUNK_SIZE);
    setTotalChunks(totalChunksCount);
    setChunksUploaded(0);
    
    setUploadStatus(`Preparing ${totalChunksCount} chunks (5MB each) for ${PARALLEL_UPLOADS}x parallel upload...`);
    setUploadProgress(2);

    // Step 1: Initialize upload session
    const initResponse = await axios.post(
      `${API}/tenant/${tenantId}/upload/init`,
      {
        filename: file.name,
        total_chunks: totalChunksCount,
        total_size: dataToUpload.size,
        original_size: originalSize,
        compressed: isCompressed
      },
      { timeout: 30000 }
    );
    
    const uploadId = initResponse.data.upload_id;
    
    // Step 2: Prepare all chunks
    const chunks = [];
    for (let i = 0; i < totalChunksCount; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, dataToUpload.size);
      chunks.push({ chunk: dataToUpload.slice(start, end), index: i });
    }
    
    // Step 3: Upload chunks in parallel (4 at a time) with resume tracking
    setUploadStatus(`Uploading ${totalChunksCount} chunks with ${PARALLEL_UPLOADS}x parallelization...`);
    await uploadChunksInParallel(chunks, uploadId, file.name, isCompressed, new Set());

    // Step 3.5: Verify all chunks were uploaded successfully
    setUploadStatus('Verifying uploaded chunks...');
    setUploadProgress(90);
    
    try {
      const verifyResponse = await axios.get(
        `${API}/tenant/${tenantId}/upload/verify/${uploadId}`,
        { timeout: 60000 }
      );
      
      if (!verifyResponse.data.valid) {
        const missingCount = verifyResponse.data.missing_count || verifyResponse.data.missing_chunks?.length || 0;
        throw new Error(`Verification failed: ${missingCount} chunks missing. Please retry upload.`);
      }
      
      console.log(`Chunk verification passed: ${verifyResponse.data.found_chunks}/${verifyResponse.data.total_chunks} chunks verified`);
    } catch (verifyError) {
      console.error('Chunk verification failed:', verifyError);
      // Don't throw - continue to complete which will give more detailed error
    }

    // Step 4: Complete upload with retry
    setUploadStatus('Processing uploaded data...');
    setUploadProgress(92);
    
    let completeSuccess = false;
    let completeAttempts = 0;
    let completeResponse = null;
    
    while (!completeSuccess) {
      completeAttempts++;
      try {
        completeResponse = await axios.post(
          `${API}/tenant/${tenantId}/upload/complete`,
          {
            upload_id: uploadId,
            filename: file.name,
            compressed: isCompressed
          },
          { timeout: 900000 }
        );
        completeSuccess = true;
      } catch (error) {
        if (abortController.current?.signal.aborted) {
          throw new Error('Upload aborted');
        }
        
        const isServerError = error.response?.status === 502 || 
                              error.response?.status === 504 || 
                              error.code === 'ECONNABORTED';
        
        if (isServerError) {
          const waitTime = Math.min(5000 * completeAttempts, 30000);
          setUploadStatus(`Processing... please wait (attempt ${completeAttempts})`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
        } else {
          throw error;
        }
      }
    }

    // Calculate final stats
    const elapsed = (Date.now() - uploadStartTime.current) / 1000;
    const speedMBps = (originalSize / 1024 / 1024 / elapsed).toFixed(2);
    
    // Clear resume state on success
    clearUploadState();
    
    setUploadProgress(100);
    setUploadResult(completeResponse.data);
    setUploadStatus(`Complete! ${speedMBps} MB/s average`);
    toast.success(`Uploaded ${completeResponse.data.total_records?.toLocaleString() || 'all'} records in ${elapsed.toFixed(1)}s!`);
    fetchQualityData();
  };

  const cancelUpload = () => {
    if (abortController.current) {
      abortController.current.abort();
    }
  };

  const getQualityColor = (score) => {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 60) return 'text-amber-500';
    return 'text-red-500';
  };

  const isLargeFile = file && file.size > CHUNK_THRESHOLD;

  return (
    <div className="space-y-6" data-testid="data-upload-page">
      <div>
        <h1 className="text-3xl font-heading font-bold text-white mb-2">{t('uploadData')}</h1>
        <p className="text-slate-400">Upload and manage your sales data</p>
      </div>

      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="bg-slate-800 border-slate-700">
          <TabsTrigger value="upload" className="data-[state=active]:bg-cyan-600">
            <Upload className="w-4 h-4 mr-2" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="quality" className="data-[state=active]:bg-cyan-600">
            <Database className="w-4 h-4 mr-2" />
            Data Quality
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Upload Sales Data</CardTitle>
              <CardDescription>Upload your CSV or Excel file with sales transaction data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Drag & Drop Zone */}
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragOver 
                    ? 'border-cyan-500 bg-cyan-500/10' 
                    : 'border-slate-700 hover:border-slate-600'
                }`}
                onClick={() => document.getElementById('file-input')?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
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
                <p className="text-slate-500 text-sm">CSV or Excel • Supports large files (300MB+)</p>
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

                  {/* Large File Indicator with optimization details */}
                  {isLargeFile && (
                    <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-lg space-y-2">
                      <div className="flex items-center gap-2">
                        <Layers className="w-5 h-5 text-cyan-500" />
                        <span className="text-cyan-400 text-sm font-medium">
                          Large file detected ({formatFileSize(file.size)})
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 pl-7 space-y-1">
                        <div className="flex items-center gap-2">
                          <Zap className="w-3 h-3 text-emerald-400" />
                          <span>5MB chunks × {PARALLEL_UPLOADS} parallel uploads (MAX SPEED)</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Zap className="w-3 h-3 text-emerald-400" />
                          <span>Auto-retry on connection errors</span>
                        </div>
                      </div>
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
                      
                      {/* Stats for large files */}
                      {isLargeFile && (
                        <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                          <span>Chunks: {chunksUploaded}/{totalChunks}</span>
                          {compressionRatio && (
                            <span className="text-emerald-400">Compressed: {compressionRatio}% smaller</span>
                          )}
                          {uploadSpeed && (
                            <span className="text-cyan-400">
                              {(uploadSpeed / 1024 / 1024).toFixed(2)} MB/s
                            </span>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={cancelUpload}
                            className="text-red-400 hover:text-red-300 h-6 px-2"
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Upload Button */}
                  {!uploading && !uploadResult && (
                    <Button
                      onClick={handleUpload}
                      className="w-full bg-cyan-600 hover:bg-cyan-500 py-6 text-lg"
                      data-testid="upload-btn"
                    >
                      <Upload className="w-5 h-5 mr-2" />
                      Upload Dataset
                    </Button>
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

                  {/* Upload Another */}
                  {uploadResult && (
                    <Button
                      variant="outline"
                      onClick={() => { setFile(null); setUploadResult(null); setUploadProgress(0); }}
                      className="w-full border-slate-700 hover:bg-slate-800"
                    >
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Upload Another File
                    </Button>
                  )}
                </div>
              )}

              {/* Expected Format */}
              <div className="bg-slate-800/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-cyan-500" />
                  <h4 className="text-white font-medium">Expected Data Format</h4>
                </div>
                <p className="text-slate-400 text-sm">Your file should have these columns</p>
                <div className="flex flex-wrap gap-2">
                  {['Zone', 'Dealcode', 'DebCode', 'Debname', 'Region', 'Brand', 'Itemcode', 'ItemName', 'Year', 'Month', 'Sales_Qty', 'Returns_Q', 'Net_Sales_Qty'].map((col) => (
                    <span key={col} className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded">
                      {col}
                    </span>
                  ))}
                </div>
                <p className="text-slate-500 text-xs">Additional columns will be preserved but may not be used in analytics.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="quality">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Database className="w-5 h-5 text-cyan-500" />
                Data Quality Report
              </CardTitle>
              <CardDescription>Analysis of your uploaded sales data</CardDescription>
            </CardHeader>
            <CardContent>
              {qualityData ? (
                <div className="space-y-6">
                  {/* Quality Score */}
                  <div className="flex items-center justify-between p-4 bg-slate-800 rounded-lg">
                    <div>
                      <p className="text-slate-400 text-sm">Overall Quality Score</p>
                      <p className={`text-4xl font-bold ${getQualityColor(qualityData.quality_score || 0)}`}>
                        {Math.round(qualityData.quality_score || 0)}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 text-sm">Total Records</p>
                      <p className="text-2xl font-bold text-white">
                        {qualityData.total_records?.toLocaleString() || 0}
                      </p>
                    </div>
                  </div>

                  {/* Quality Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-800 rounded-lg">
                      <p className="text-slate-400 text-sm">Completeness</p>
                      <p className="text-xl font-bold text-emerald-500">
                        {(100 - (qualityData.missing_percentage || 0)).toFixed(1)}%
                      </p>
                    </div>
                    <div className="p-4 bg-slate-800 rounded-lg">
                      <p className="text-slate-400 text-sm">Unique Regions</p>
                      <p className="text-xl font-bold text-cyan-500">
                        {qualityData.unique_regions || 0}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-800 rounded-lg">
                      <p className="text-slate-400 text-sm">Unique Brands</p>
                      <p className="text-xl font-bold text-purple-500">
                        {qualityData.unique_brands || 0}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-800 rounded-lg">
                      <p className="text-slate-400 text-sm">Date Range</p>
                      <p className="text-xl font-bold text-amber-500">
                        {qualityData.date_range?.years?.length || 0} years
                      </p>
                    </div>
                  </div>

                  {/* Refresh Button */}
                  <Button
                    variant="outline"
                    onClick={fetchQualityData}
                    className="border-slate-700 hover:bg-slate-800"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh Quality Data
                  </Button>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Database className="w-12 h-12 mx-auto text-slate-600 mb-4" />
                  <p className="text-slate-400">No data uploaded yet</p>
                  <p className="text-slate-500 text-sm">Upload a dataset to see quality metrics</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
