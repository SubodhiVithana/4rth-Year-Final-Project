import { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Progress } from '../../components/ui/progress';
import { Badge } from '../../components/ui/badge';
import { 
  Upload as UploadIcon, FileSpreadsheet, CheckCircle, AlertTriangle, X, 
  FileText, Calendar, Database, Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Upload() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  const fileInputRef = useRef(null);
  
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dataQuality, setDataQuality] = useState(null);
  const [currentQuality, setCurrentQuality] = useState(null);

  useState(() => {
    fetchCurrentQuality();
  }, []);

  const fetchCurrentQuality = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/data-quality`);
      setCurrentQuality(response.data);
    } catch (error) {
      console.error('Failed to fetch data quality');
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const validTypes = ['.csv', '.xlsx', '.xls'];
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      if (!validTypes.includes(ext)) {
        toast.error('Please upload CSV or Excel files only');
        return;
      }
      setSelectedFile(file);
      setDataQuality(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await axios.post(
        `${API}/tenant/${tenantId}/upload`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      clearInterval(progressInterval);
      setUploadProgress(100);
      setDataQuality(response.data);
      
      if (response.data.valid) {
        toast.success('Data uploaded and validated successfully!');
      } else {
        toast.warning('Data uploaded but quality issues detected');
      }
      
      fetchCurrentQuality();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setDataQuality(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getQualityColor = (score) => {
    if (score >= 90) return 'text-emerald-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getQualityBg = (score) => {
    if (score >= 90) return 'bg-emerald-500';
    if (score >= 70) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6" data-testid="upload-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('uploadSalesData')}
        </h1>
        <p className="text-neutral-400 mt-1">{t('uploadHelper')}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload Section */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <UploadIcon className="w-5 h-5 text-sky-500" />
              Upload File
            </CardTitle>
            <CardDescription>Supported formats: CSV, XLSX, XLS</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Drop Zone */}
            <div 
              className={`border-2 border-dashed rounded-sm p-8 text-center cursor-pointer transition-colors ${
                selectedFile ? 'border-sky-500 bg-sky-500/10' : 'border-white/20 hover:border-white/40'
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
                data-testid="file-input"
              />
              
              {selectedFile ? (
                <div className="space-y-2">
                  <FileSpreadsheet className="w-12 h-12 mx-auto text-sky-500" />
                  <p className="text-white font-medium">{selectedFile.name}</p>
                  <p className="text-neutral-400 text-sm">
                    {(selectedFile.size / 1024).toFixed(1)} KB
                  </p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={(e) => { e.stopPropagation(); clearFile(); }}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <UploadIcon className="w-12 h-12 mx-auto text-neutral-500" />
                  <p className="text-neutral-400">Click to select file or drag and drop</p>
                  <p className="text-neutral-500 text-sm">Maximum file size: 10MB</p>
                </div>
              )}
            </div>

            {/* Upload Progress */}
            {uploading && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-400">Uploading...</span>
                  <span className="text-sky-400">{uploadProgress}%</span>
                </div>
                <Progress value={uploadProgress} className="h-2" />
              </div>
            )}

            {/* Upload Button */}
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="w-full bg-sky-600 hover:bg-sky-500 font-bold uppercase tracking-wider"
              data-testid="upload-btn"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <UploadIcon className="w-4 h-4 mr-2" />
                  Upload & Validate
                </>
              )}
            </Button>

            {/* Required Columns */}
            <Alert className="bg-sky-950/30 border-sky-500/30">
              <FileText className="h-4 w-4 text-sky-500" />
              <AlertDescription className="text-sky-200 text-sm">
                Required columns: <code className="font-mono bg-black/30 px-1 rounded">date</code>, 
                <code className="font-mono bg-black/30 px-1 rounded ml-1">product_name</code>, 
                <code className="font-mono bg-black/30 px-1 rounded ml-1">quantity</code>, 
                <code className="font-mono bg-black/30 px-1 rounded ml-1">unit_price</code>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Data Quality Section */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Database className="w-5 h-5 text-orange-500" />
              {t('dataQuality')}
            </CardTitle>
            <CardDescription>Validation results from your upload</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {dataQuality ? (
              <>
                {/* Quality Score */}
                <div className="text-center p-6 bg-neutral-800 rounded-sm">
                  <p className="text-neutral-400 text-sm uppercase tracking-wider mb-2">{t('qualityScore')}</p>
                  <p className={`text-5xl font-black font-heading ${getQualityColor(dataQuality.quality_score)}`}>
                    {dataQuality.quality_score}%
                  </p>
                  <Badge className={`mt-2 ${dataQuality.valid ? 'bg-emerald-500' : 'bg-orange-500'}`}>
                    {dataQuality.valid ? 'Ready for Training' : 'Needs Review'}
                  </Badge>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <p className="text-neutral-400 text-xs uppercase">Total Records</p>
                    <p className="text-2xl font-bold text-white">{dataQuality.total_records.toLocaleString()}</p>
                  </div>
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <p className="text-neutral-400 text-xs uppercase">{t('missingValues')}</p>
                    <p className={`text-2xl font-bold ${dataQuality.missing_percentage > 5 ? 'text-red-500' : 'text-emerald-500'}`}>
                      {dataQuality.missing_percentage}%
                    </p>
                  </div>
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <p className="text-neutral-400 text-xs uppercase">{t('duplicates')}</p>
                    <p className={`text-2xl font-bold ${dataQuality.duplicates > 0 ? 'text-yellow-500' : 'text-emerald-500'}`}>
                      {dataQuality.duplicates}
                    </p>
                  </div>
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <p className="text-neutral-400 text-xs uppercase">{t('dateRange')}</p>
                    <p className="text-sm text-white">
                      {dataQuality.date_range.from ? (
                        <>
                          {new Date(dataQuality.date_range.from).toLocaleDateString()} - 
                          {new Date(dataQuality.date_range.to).toLocaleDateString()}
                        </>
                      ) : 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Validation Status */}
                {dataQuality.valid ? (
                  <Alert className="bg-emerald-950/30 border-emerald-500/30">
                    <CheckCircle className="h-4 w-4 text-emerald-500" />
                    <AlertDescription className="text-emerald-200">
                      Data quality is sufficient for model training. You can now proceed to forecasting.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert className="bg-orange-950/30 border-orange-500/30">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    <AlertDescription className="text-orange-200">
                      Data quality score is below 70%. Please review and clean your data before training.
                    </AlertDescription>
                  </Alert>
                )}
              </>
            ) : currentQuality ? (
              <>
                {/* Current Data Quality */}
                <div className="text-center p-6 bg-neutral-800 rounded-sm">
                  <p className="text-neutral-400 text-sm uppercase tracking-wider mb-2">Current {t('qualityScore')}</p>
                  <p className={`text-5xl font-black font-heading ${getQualityColor(currentQuality.quality_score)}`}>
                    {currentQuality.quality_score}%
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <p className="text-neutral-400 text-xs uppercase">Total Records</p>
                    <p className="text-2xl font-bold text-white">{currentQuality.total_records?.toLocaleString() || 0}</p>
                  </div>
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <p className="text-neutral-400 text-xs uppercase">Last Upload</p>
                    <p className="text-sm text-white">
                      {currentQuality.last_upload ? new Date(currentQuality.last_upload).toLocaleDateString() : 'Never'}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-12">
                <UploadIcon className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
                <p className="text-neutral-400">Upload a file to see data quality metrics</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
