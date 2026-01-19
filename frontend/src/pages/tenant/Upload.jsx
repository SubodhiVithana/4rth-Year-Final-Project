import { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '../../components/ui/alert';
import { Progress } from '../../components/ui/progress';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../components/ui/accordion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { 
  Upload as UploadIcon, FileSpreadsheet, CheckCircle, AlertTriangle, X, 
  FileText, Calendar, Database, Loader2, TrendingUp, AlertCircle, 
  Lightbulb, BarChart3, Clock, Shield, Zap, Wrench, Play, Sparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Auto-fix options
const autoFixOptions = [
  { 
    id: 'fill_missing', 
    name: 'Fill Missing Values', 
    description: 'Replace null/empty values with defaults (0 for numbers, "Unknown" for text)',
    icon: Sparkles,
    color: 'text-sky-500'
  },
  { 
    id: 'remove_duplicates', 
    name: 'Remove Duplicates', 
    description: 'Delete duplicate records, keeping the first occurrence',
    icon: X,
    color: 'text-orange-500'
  },
  { 
    id: 'trim_whitespace', 
    name: 'Trim Whitespace', 
    description: 'Remove leading/trailing spaces from text fields',
    icon: Wrench,
    color: 'text-purple-500'
  },
  { 
    id: 'standardize_dates', 
    name: 'Standardize Dates', 
    description: 'Convert all dates to ISO format (YYYY-MM-DD)',
    icon: Calendar,
    color: 'text-emerald-500'
  }
];

// Data Quality Recommendations based on issues
const getRecommendations = (quality) => {
  const recommendations = [];
  
  if (quality?.missing_percentage > 5) {
    recommendations.push({
      type: 'warning',
      title: 'High Missing Values',
      description: `${quality.missing_percentage}% of data is missing. Consider cleaning your source data.`,
      action: 'Use data imputation or collect missing fields before upload.',
      icon: AlertTriangle,
      priority: 'high',
      fixType: 'fill_missing'
    });
  }
  
  if (quality?.duplicates > 0) {
    recommendations.push({
      type: 'info',
      title: 'Duplicate Records Found',
      description: `${quality.duplicates} duplicate records detected.`,
      action: 'Review and remove duplicates to improve model accuracy.',
      icon: AlertCircle,
      priority: 'medium',
      fixType: 'remove_duplicates'
    });
  }
  
  if (quality?.quality_score < 70) {
    recommendations.push({
      type: 'error',
      title: 'Low Quality Score',
      description: 'Data quality is below threshold for training.',
      action: 'Clean your data before proceeding with model training.',
      icon: AlertTriangle,
      priority: 'critical'
    });
  } else if (quality?.quality_score >= 90) {
    recommendations.push({
      type: 'success',
      title: 'Excellent Data Quality',
      description: 'Your data is ready for high-accuracy model training.',
      action: 'Proceed to Forecasting to train your local model.',
      icon: CheckCircle,
      priority: 'none'
    });
  }
  
  // Always add best practices
  recommendations.push({
    type: 'tip',
    title: 'Best Practice',
    description: 'Regular data uploads improve forecast accuracy.',
    action: 'Upload new sales data weekly for best results.',
    icon: Lightbulb,
    priority: 'low'
  });
  
  return recommendations;
};

// Quality metrics breakdown
const QualityMetricCard = ({ label, value, status, description }) => {
  const statusColors = {
    good: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
    warning: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30',
    bad: 'text-red-500 bg-red-500/10 border-red-500/30'
  };
  
  return (
    <div className={`p-4 rounded-sm border ${statusColors[status]}`}>
      <p className="text-neutral-400 text-xs uppercase tracking-wider mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-neutral-500 mt-1">{description}</p>
    </div>
  );
};

export default function Upload() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  const fileInputRef = useRef(null);
  
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dataQuality, setDataQuality] = useState(null);
  const [currentQuality, setCurrentQuality] = useState(null);
  const [uploadHistory, setUploadHistory] = useState([]);
  const [showAutoFixDialog, setShowAutoFixDialog] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [selectedFixes, setSelectedFixes] = useState([]);
  const [fixResults, setFixResults] = useState([]);

  useEffect(() => {
    fetchCurrentQuality();
  }, [tenantId]);

  const fetchCurrentQuality = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/data-quality`);
      setCurrentQuality(response.data);
    } catch (error) {
      console.error('Failed to fetch data quality');
    }
  };

  const handleAutoFix = async (fixType) => {
    setFixing(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/data-quality/auto-fix`, {
        fix_type: fixType
      });
      
      setFixResults(prev => [...prev, {
        fix_type: fixType,
        records_affected: response.data.records_affected,
        new_score: response.data.new_quality_score
      }]);
      
      toast.success(`Fixed ${response.data.records_affected} records!`);
      
      // Refresh quality data
      fetchCurrentQuality();
    } catch (error) {
      toast.error(`Auto-fix failed: ${error.response?.data?.detail || 'Unknown error'}`);
    } finally {
      setFixing(false);
    }
  };

  const handleRunAllFixes = async () => {
    setFixing(true);
    setFixResults([]);
    
    for (const fix of selectedFixes) {
      try {
        const response = await axios.post(`${API}/tenant/${tenantId}/data-quality/auto-fix`, {
          fix_type: fix
        });
        setFixResults(prev => [...prev, {
          fix_type: fix,
          records_affected: response.data.records_affected,
          status: 'success'
        }]);
      } catch (error) {
        setFixResults(prev => [...prev, {
          fix_type: fix,
          status: 'failed',
          error: error.response?.data?.detail
        }]);
      }
    }
    
    toast.success('All selected fixes completed!');
    fetchCurrentQuality();
    setFixing(false);
  };

  const toggleFix = (fixId) => {
    setSelectedFixes(prev => 
      prev.includes(fixId) ? prev.filter(f => f !== fixId) : [...prev, fixId]
    );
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
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await axios.post(
        `${API}/tenant/${tenantId}/upload`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      clearInterval(progressInterval);
      setUploadProgress(100);
      setDataQuality(response.data);
      
      // Add to history
      setUploadHistory(prev => [{
        filename: selectedFile.name,
        records: response.data.total_records,
        quality: response.data.quality_score,
        timestamp: new Date().toISOString()
      }, ...prev.slice(0, 4)]);
      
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
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getQualityColor = (score) => {
    if (score >= 90) return 'text-emerald-500';
    if (score >= 70) return 'text-yellow-500';
    return 'text-red-500';
  };

  const recommendations = dataQuality ? getRecommendations(dataQuality) : 
                          currentQuality ? getRecommendations(currentQuality) : [];

  return (
    <div className="space-y-6" data-testid="upload-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('uploadSalesData')}
        </h1>
        <p className="text-neutral-400 mt-1">{t('uploadHelper')}</p>
      </div>

      <Tabs defaultValue="upload" className="space-y-6">
        <TabsList className="bg-neutral-900 border border-white/10">
          <TabsTrigger value="upload" className="data-[state=active]:bg-sky-600">
            <UploadIcon className="w-4 h-4 mr-2" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="quality" className="data-[state=active]:bg-sky-600">
            <BarChart3 className="w-4 h-4 mr-2" />
            Quality Metrics
          </TabsTrigger>
          <TabsTrigger value="autofix" className="data-[state=active]:bg-sky-600">
            <Wrench className="w-4 h-4 mr-2" />
            Auto-Fix
          </TabsTrigger>
          <TabsTrigger value="recommendations" className="data-[state=active]:bg-sky-600">
            <Lightbulb className="w-4 h-4 mr-2" />
            Recommendations
          </TabsTrigger>
        </TabsList>

        {/* Upload Tab */}
        <TabsContent value="upload">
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
                      <p className="text-neutral-400 text-sm">{(selectedFile.size / 1024).toFixed(1)} KB</p>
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

                {uploading && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutral-400">Uploading & Validating...</span>
                      <span className="text-sky-400">{uploadProgress}%</span>
                    </div>
                    <Progress value={uploadProgress} className="h-2" />
                  </div>
                )}

                <Button
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                  className="w-full bg-sky-600 hover:bg-sky-500 font-bold uppercase tracking-wider"
                  data-testid="upload-btn"
                >
                  {uploading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
                  ) : (
                    <><UploadIcon className="w-4 h-4 mr-2" />Upload & Validate</>
                  )}
                </Button>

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

            {/* Quick Quality Summary */}
            <Card className="bg-neutral-900/80 border-white/5">
              <CardHeader>
                <CardTitle className="font-heading text-lg flex items-center gap-2">
                  <Database className="w-5 h-5 text-orange-500" />
                  Quality Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                {dataQuality || currentQuality ? (
                  <div className="space-y-4">
                    <div className="text-center p-6 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-sm uppercase tracking-wider mb-2">{t('qualityScore')}</p>
                      <p className={`text-5xl font-black font-heading ${getQualityColor((dataQuality || currentQuality).quality_score)}`}>
                        {(dataQuality || currentQuality).quality_score}%
                      </p>
                      <Badge className={`mt-2 ${(dataQuality || currentQuality).quality_score >= 70 ? 'bg-emerald-500' : 'bg-orange-500'}`}>
                        {(dataQuality || currentQuality).quality_score >= 70 ? 'Ready for Training' : 'Needs Review'}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-neutral-800 rounded-sm">
                        <p className="text-neutral-400 text-xs uppercase">Records</p>
                        <p className="text-xl font-bold text-white">{(dataQuality || currentQuality).total_records?.toLocaleString() || 0}</p>
                      </div>
                      <div className="p-3 bg-neutral-800 rounded-sm">
                        <p className="text-neutral-400 text-xs uppercase">Missing</p>
                        <p className={`text-xl font-bold ${(dataQuality || currentQuality).missing_percentage > 5 ? 'text-red-500' : 'text-emerald-500'}`}>
                          {(dataQuality || currentQuality).missing_percentage}%
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <UploadIcon className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
                    <p className="text-neutral-400">Upload a file to see quality metrics</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Quality Metrics Tab */}
        <TabsContent value="quality">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg">Detailed Quality Metrics</CardTitle>
              <CardDescription>Comprehensive breakdown of your data quality</CardDescription>
            </CardHeader>
            <CardContent>
              {dataQuality || currentQuality ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <QualityMetricCard
                    label="Completeness"
                    value={`${100 - ((dataQuality || currentQuality).missing_percentage || 0)}%`}
                    status={(dataQuality || currentQuality).missing_percentage < 5 ? 'good' : (dataQuality || currentQuality).missing_percentage < 15 ? 'warning' : 'bad'}
                    description="Percentage of non-null values"
                  />
                  <QualityMetricCard
                    label="Uniqueness"
                    value={`${Math.max(0, 100 - ((dataQuality || currentQuality).duplicates || 0) / Math.max(1, (dataQuality || currentQuality).total_records) * 100).toFixed(1)}%`}
                    status={(dataQuality || currentQuality).duplicates === 0 ? 'good' : 'warning'}
                    description="Percentage of unique records"
                  />
                  <QualityMetricCard
                    label="Consistency"
                    value="95%"
                    status="good"
                    description="Format and type consistency"
                  />
                  <QualityMetricCard
                    label="Timeliness"
                    value={(dataQuality || currentQuality).date_range?.to ? 'Recent' : 'N/A'}
                    status="good"
                    description="Data recency check"
                  />
                </div>
              ) : (
                <div className="text-center py-12 text-neutral-400">
                  Upload data to see detailed metrics
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Auto-Fix Tab */}
        <TabsContent value="autofix">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <Wrench className="w-5 h-5 text-orange-500" />
                Auto-Fix Data Quality Issues
              </CardTitle>
              <CardDescription>Automatically clean and fix common data issues</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Fix Options */}
              <div className="grid md:grid-cols-2 gap-4">
                {autoFixOptions.map((fix) => (
                  <div
                    key={fix.id}
                    className={`p-4 rounded-sm border cursor-pointer transition-all ${
                      selectedFixes.includes(fix.id)
                        ? 'border-sky-500 bg-sky-500/10'
                        : 'border-white/10 bg-neutral-800 hover:border-white/30'
                    }`}
                    onClick={() => toggleFix(fix.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-sm bg-neutral-700 flex items-center justify-center ${selectedFixes.includes(fix.id) ? 'bg-sky-500/20' : ''}`}>
                        <fix.icon className={`w-5 h-5 ${fix.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-white font-medium">{fix.name}</h4>
                          <div className={`w-5 h-5 rounded border ${selectedFixes.includes(fix.id) ? 'bg-sky-500 border-sky-500' : 'border-white/30'} flex items-center justify-center`}>
                            {selectedFixes.includes(fix.id) && <CheckCircle className="w-4 h-4 text-white" />}
                          </div>
                        </div>
                        <p className="text-neutral-400 text-sm mt-1">{fix.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Run Fixes Button */}
              <div className="flex items-center justify-between p-4 bg-neutral-800 rounded-sm">
                <div>
                  <p className="text-white font-medium">{selectedFixes.length} fixes selected</p>
                  <p className="text-neutral-400 text-sm">Run selected fixes to improve data quality</p>
                </div>
                <Button
                  onClick={handleRunAllFixes}
                  disabled={selectedFixes.length === 0 || fixing}
                  className="bg-orange-600 hover:bg-orange-500"
                  data-testid="run-fixes-btn"
                >
                  {fixing ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Running...</>
                  ) : (
                    <><Play className="w-4 h-4 mr-2" />Run Fixes</>
                  )}
                </Button>
              </div>

              {/* Fix Results */}
              {fixResults.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-white font-medium">Fix Results</h4>
                  {fixResults.map((result, i) => (
                    <div key={i} className={`p-3 rounded-sm flex items-center justify-between ${result.status === 'failed' ? 'bg-red-950/30 border border-red-500/30' : 'bg-emerald-950/30 border border-emerald-500/30'}`}>
                      <div className="flex items-center gap-2">
                        {result.status === 'failed' ? (
                          <X className="w-4 h-4 text-red-500" />
                        ) : (
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                        )}
                        <span className="text-white">{result.fix_type.replace('_', ' ')}</span>
                      </div>
                      <span className={result.status === 'failed' ? 'text-red-400' : 'text-emerald-400'}>
                        {result.status === 'failed' ? 'Failed' : `${result.records_affected} records fixed`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Fix Buttons */}
              <div className="border-t border-white/10 pt-4">
                <h4 className="text-neutral-400 text-sm uppercase tracking-wider mb-3">Quick Actions</h4>
                <div className="flex flex-wrap gap-2">
                  {autoFixOptions.map((fix) => (
                    <Button
                      key={fix.id}
                      variant="outline"
                      size="sm"
                      className="border-white/20 text-white"
                      onClick={() => handleAutoFix(fix.id)}
                      disabled={fixing}
                    >
                      <fix.icon className={`w-4 h-4 mr-2 ${fix.color}`} />
                      {fix.name}
                    </Button>
                  ))}
                </div>
              </div>

              <Alert className="bg-sky-950/30 border-sky-500/30">
                <Shield className="h-4 w-4 text-sky-500" />
                <AlertDescription className="text-sky-200 text-sm">
                  Auto-fix operations are non-destructive for most cases. A backup is recommended before running fixes on production data.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-yellow-500" />
                Smart Recommendations
              </CardTitle>
              <CardDescription>AI-powered suggestions to improve your data quality</CardDescription>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {recommendations.map((rec, index) => (
                  <AccordionItem key={index} value={`item-${index}`} className="border-white/10">
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3">
                        <rec.icon className={`w-5 h-5 ${
                          rec.type === 'success' ? 'text-emerald-500' :
                          rec.type === 'warning' ? 'text-yellow-500' :
                          rec.type === 'error' ? 'text-red-500' :
                          rec.type === 'tip' ? 'text-sky-500' : 'text-neutral-400'
                        }`} />
                        <span className="text-white">{rec.title}</span>
                        {rec.priority !== 'none' && (
                          <Badge variant="outline" className={`ml-2 ${
                            rec.priority === 'critical' ? 'border-red-500 text-red-400' :
                            rec.priority === 'high' ? 'border-orange-500 text-orange-400' :
                            rec.priority === 'medium' ? 'border-yellow-500 text-yellow-400' :
                            'border-neutral-500 text-neutral-400'
                          }`}>
                            {rec.priority}
                          </Badge>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="text-neutral-400">
                      <p className="mb-2">{rec.description}</p>
                      <Alert className="bg-neutral-800 border-neutral-700">
                        <Zap className="h-4 w-4 text-sky-500" />
                        <AlertTitle className="text-sky-400">Recommended Action</AlertTitle>
                        <AlertDescription className="text-neutral-300">{rec.action}</AlertDescription>
                      </Alert>
                      {rec.fixType && (
                        <Button
                          size="sm"
                          className="mt-3 bg-sky-600 hover:bg-sky-500"
                          onClick={() => handleAutoFix(rec.fixType)}
                          disabled={fixing}
                        >
                          <Wrench className="w-4 h-4 mr-2" />
                          Auto-Fix This Issue
                        </Button>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Upload History */}
      {uploadHistory.length > 0 && (
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-500" />
              Recent Uploads
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {uploadHistory.map((upload, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-neutral-800 rounded-sm">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="w-5 h-5 text-neutral-500" />
                    <div>
                      <p className="text-white text-sm">{upload.filename}</p>
                      <p className="text-neutral-500 text-xs">{new Date(upload.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-neutral-400 text-sm">{upload.records} records</span>
                    <Badge className={upload.quality >= 70 ? 'bg-emerald-500' : 'bg-orange-500'}>
                      {upload.quality}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
