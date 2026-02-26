import { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { 
  Upload, FileSpreadsheet, CheckCircle, XCircle, AlertCircle, Database,
  Loader2, Download, RefreshCw, Trash2, Layers
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

// Chunk size: 5MB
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
    toast.success(`File selected: ${file.name} ${useChunked ? '(will use chunked upload)' : ''}`);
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

  // Chunked upload for large files
  const handleChunkedUpload = async () => {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    
    try {
      // Step 1: Initialize upload session
      setUploadStatus('Initializing upload...');
      const initResponse = await axios.post(`${API}/tenant/${tenantId}/upload/init`, {
        filename: file.name,
        total_chunks: totalChunks,
        total_size: file.size
      });
      
      const uploadId = initResponse.data.upload_id;
      setUploadStatus(`Upload session created: ${uploadId.slice(0, 8)}...`);

      // Step 2: Upload chunks
      for (let i = 0; i < totalChunks; i++) {
        const start = i * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);
        
        const formData = new FormData();
        formData.append('file', chunk, `chunk_${i}`);
        
        setUploadStatus(`Uploading chunk ${i + 1}/${totalChunks}...`);
        
        await axios.post(
          `${API}/tenant/${tenantId}/upload/chunk/${uploadId}/${i}`,
          formData,
          {
            headers: { 'Content-Type': 'multipart/form-data' }
          }
        );
        
        const progress = Math.round(((i + 1) / totalChunks) * 90); // Reserve 10% for processing
        setUploadProgress(progress);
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
      setUploadStatus('Upload complete!');
      toast.success(`Successfully uploaded ${completeResponse.data.total_records.toLocaleString()} records!`);
      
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

  return (
    <div className="space-y-6" data-testid="data-upload-page">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Data Upload</h1>
        <p className="text-slate-400 mt-1">Upload your sales data (CSV or Excel, max 500MB with chunked upload)</p>
      </div>

      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="upload" className="data-[state=active]:bg-cyan-600">
            <Upload className="w-4 h-4 mr-2" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="quality" className="data-[state=active]:bg-cyan-600">
            <Database className="w-4 h-4 mr-2" />
            Quality Metrics
          </TabsTrigger>
          <TabsTrigger value="columns" className="data-[state=active]:bg-cyan-600">
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            Required Columns
          </TabsTrigger>
        </TabsList>

        {/* UPLOAD TAB */}
        <TabsContent value="upload">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Drop Zone */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Upload File</CardTitle>
                <CardDescription>Drag & drop or click to select (supports large files up to 500MB)</CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
                    dragOver 
                      ? 'border-cyan-500 bg-cyan-500/10' 
                      : 'border-slate-700 hover:border-slate-600'
                  }`}
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onClick={() => document.getElementById('file-input').click()}
                  data-testid="drop-zone"
                >
                  <input
                    id="file-input"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <Upload className={`w-16 h-16 mx-auto mb-4 ${dragOver ? 'text-cyan-500' : 'text-slate-500'}`} />
                  <p className="text-white font-medium mb-2">
                    {dragOver ? 'Drop file here' : 'Click or drag file to upload'}
                  </p>
                  <p className="text-slate-500 text-sm">CSV or Excel • Max 500MB</p>
                  <p className="text-slate-600 text-xs mt-2">Large files (50MB+) use chunked upload automatically</p>
                </div>

                {/* Selected File */}
                {file && (
                  <div className="mt-4 p-4 bg-slate-800 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <FileSpreadsheet className="w-10 h-10 text-cyan-500" />
                        <div>
                          <p className="text-white font-medium">{file.name}</p>
                          <p className="text-slate-500 text-sm">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => { setFile(null); setUploadResult(null); setIsChunkedUpload(false); }}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                    
                    {/* Chunked Upload Indicator */}
                    {isChunkedUpload && (
                      <div className="mt-3 flex items-center gap-2 text-amber-400 text-sm">
                        <Layers className="w-4 h-4" />
                        <span>Large file detected - using chunked upload for reliability</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Upload Progress */}
                {uploading && (
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">{uploadStatus || 'Uploading...'}</span>
                      <span className="text-white">{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} className="h-2" />
                    {isChunkedUpload && (
                      <p className="text-slate-500 text-xs">
                        Chunked upload in progress - do not close this page
                      </p>
                    )}
                  </div>
                )}

                {/* Upload Button */}
                <Button
                  onClick={handleUpload}
                  disabled={!file || uploading}
                  className="w-full mt-4 bg-cyan-600 hover:bg-cyan-500 font-semibold py-5"
                  data-testid="upload-btn"
                >
                  {uploading ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{uploadStatus || 'Uploading...'}</>
                  ) : (
                    <><Upload className="mr-2 h-4 w-4" />Upload & Validate</>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Upload Result */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Upload Result</CardTitle>
                <CardDescription>Data validation summary</CardDescription>
              </CardHeader>
              <CardContent>
                {uploadResult ? (
                  <div className="space-y-4">
                    {/* Status */}
                    <Alert className={uploadResult.valid ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-amber-950/30 border-amber-500/30'}>
                      {uploadResult.valid ? (
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                      )}
                      <AlertDescription className={uploadResult.valid ? 'text-emerald-300' : 'text-amber-300'}>
                        {uploadResult.valid 
                          ? 'Data validation passed!' 
                          : 'Data has quality issues. Consider using auto-fix.'}
                      </AlertDescription>
                    </Alert>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-slate-800 rounded-lg">
                        <p className="text-slate-400 text-sm">Total Records</p>
                        <p className="text-2xl font-bold text-white">{uploadResult.total_records.toLocaleString()}</p>
                      </div>
                      <div className="p-4 bg-slate-800 rounded-lg">
                        <p className="text-slate-400 text-sm">Quality Score</p>
                        <p className={`text-2xl font-bold ${uploadResult.quality_score >= 80 ? 'text-emerald-500' : uploadResult.quality_score >= 60 ? 'text-amber-500' : 'text-red-500'}`}>
                          {uploadResult.quality_score}%
                        </p>
                      </div>
                      <div className="p-4 bg-slate-800 rounded-lg">
                        <p className="text-slate-400 text-sm">Missing Data</p>
                        <p className="text-2xl font-bold text-white">{uploadResult.missing_percentage}%</p>
                      </div>
                      <div className="p-4 bg-slate-800 rounded-lg">
                        <p className="text-slate-400 text-sm">Duplicates</p>
                        <p className="text-2xl font-bold text-white">{uploadResult.duplicates}</p>
                      </div>
                    </div>

                    {/* Columns Found */}
                    <div className="p-4 bg-slate-800 rounded-lg">
                      <p className="text-slate-400 text-sm mb-2">Columns Found ({uploadResult.columns.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {uploadResult.columns.map((col, i) => (
                          <span key={i} className="px-2 py-1 bg-slate-700 rounded text-xs text-white">
                            {col}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Years */}
                    {uploadResult.date_range?.years?.length > 0 && (
                      <div className="p-4 bg-slate-800 rounded-lg">
                        <p className="text-slate-400 text-sm mb-2">Data Years</p>
                        <p className="text-white">{uploadResult.date_range.years.join(', ')}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <Database className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-500">Upload a file to see validation results</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* QUALITY METRICS TAB */}
        <TabsContent value="quality">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white">Data Quality Metrics</CardTitle>
                <CardDescription>Current data quality analysis</CardDescription>
              </div>
              <Button 
                variant="outline" 
                onClick={fetchQualityData}
                className="border-slate-700 text-white"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              {qualityData?.has_data ? (
                <div className="grid md:grid-cols-4 gap-4">
                  <div className="p-6 bg-slate-800 rounded-xl text-center">
                    <div className="w-24 h-24 rounded-full bg-slate-900 mx-auto flex items-center justify-center mb-4">
                      <span className={`text-3xl font-bold ${qualityData.quality_score >= 80 ? 'text-emerald-500' : qualityData.quality_score >= 60 ? 'text-amber-500' : 'text-red-500'}`}>
                        {qualityData.quality_score}%
                      </span>
                    </div>
                    <p className="text-white font-medium">Quality Score</p>
                  </div>
                  <div className="p-6 bg-slate-800 rounded-xl text-center">
                    <Database className="w-12 h-12 text-cyan-500 mx-auto mb-4" />
                    <p className="text-3xl font-bold text-white">{qualityData.total_records.toLocaleString()}</p>
                    <p className="text-slate-400">Total Records</p>
                  </div>
                  <div className="p-6 bg-slate-800 rounded-xl text-center">
                    <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                    <p className="text-3xl font-bold text-white">{qualityData.completeness}%</p>
                    <p className="text-slate-400">Completeness</p>
                  </div>
                  <div className="p-6 bg-slate-800 rounded-xl text-center">
                    <XCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                    <p className="text-3xl font-bold text-white">{qualityData.missing_percentage}%</p>
                    <p className="text-slate-400">Missing Data</p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center">
                  <Database className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-500">No data uploaded yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* REQUIRED COLUMNS TAB */}
        <TabsContent value="columns">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Required Columns</CardTitle>
              <CardDescription>Your data file should contain these columns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {expectedColumns.map((col, i) => (
                  <div key={i} className="p-4 bg-slate-800 rounded-lg flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-cyan-500/20 flex items-center justify-center">
                      <span className="text-cyan-500 font-mono text-sm">{i + 1}</span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{col}</p>
                      <p className="text-slate-500 text-xs">
                        {col.includes('Qty') ? 'Numeric' : col.includes('code') ? 'Code/ID' : 'Text'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <Alert className="mt-6 bg-slate-800 border-slate-700">
                <AlertCircle className="h-4 w-4 text-cyan-500" />
                <AlertDescription className="text-slate-300">
                  Column names are case-insensitive. The system will auto-map similar column names.
                </AlertDescription>
              </Alert>

              <div className="mt-6 flex gap-4">
                <Button variant="outline" className="border-slate-700 text-white">
                  <Download className="w-4 h-4 mr-2" />
                  Download Sample CSV
                </Button>
                <Button variant="outline" className="border-slate-700 text-white">
                  <Download className="w-4 h-4 mr-2" />
                  Download Sample Excel
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
