import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
import { 
  FileText, Calendar, Download, Loader2, Trash2, CheckCircle, BarChart3, 
  TrendingUp, MapPin, Tag, Users, Clock, Mail, Play, History, 
  ChevronRight, Target, ArrowUpRight, ArrowDownRight, Settings2, Eye
} from 'lucide-react';
import { toast } from 'sonner';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

// Report type configurations
const REPORT_TYPES = [
  { 
    id: 'sales_performance', 
    name: 'Sales Performance', 
    icon: TrendingUp, 
    color: 'cyan',
    description: 'Target vs Achievement, MTD/YTD analysis'
  },
  { 
    id: 'regional_analysis', 
    name: 'Regional Analysis', 
    icon: MapPin, 
    color: 'emerald',
    description: 'Area-wise contribution & performers'
  },
  { 
    id: 'brand_performance', 
    name: 'Brand Performance', 
    icon: Tag, 
    color: 'purple',
    description: 'Brand-wise sales & contribution'
  },
  { 
    id: 'dealer_analysis', 
    name: 'Dealer Analysis', 
    icon: Users, 
    color: 'amber',
    description: 'Dealer performance & rankings'
  },
  { 
    id: 'executive_summary', 
    name: 'Executive Summary', 
    icon: BarChart3, 
    color: 'blue',
    description: 'KPIs, highlights & key insights'
  },
  { 
    id: 'forecast_report', 
    name: 'Forecast Report', 
    icon: Target, 
    color: 'pink',
    description: 'ML predictions & future outlook'
  }
];

export default function Reports() {
  const { tenantId } = useParams();
  
  // State
  const [activeTab, setActiveTab] = useState('generate');
  const [generating, setGenerating] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState(null);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [reportPreview, setReportPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  
  // Report Configuration
  const [reportConfig, setReportConfig] = useState({
    report_type: 'sales_performance',
    period: 'current_month',
    compare_with: 'previous_month',
    region: 'all',
    brand: 'all',
    format: 'pdf',
    include_charts: true,
    include_recommendations: true
  });
  
  // Schedules
  const [schedules, setSchedules] = useState([]);
  const [newSchedule, setNewSchedule] = useState({
    name: '',
    report_type: 'sales_performance',
    frequency: 'weekly',
    format: 'pdf',
    email_recipients: '',
    include_charts: true
  });
  const [creating, setCreating] = useState(false);
  
  // Report History
  const [reportHistory, setReportHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Filter Options
  const [regions, setRegions] = useState([]);
  const [brands, setBrands] = useState([]);

  useEffect(() => {
    fetchSchedules();
    fetchReportHistory();
    fetchFilterOptions();
  }, [tenantId]);

  const fetchFilterOptions = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/filter-options`);
      setRegions(response.data.regions || []);
      setBrands(response.data.brands || []);
    } catch (error) {
      console.error('Failed to fetch filter options');
    }
  };

  const fetchSchedules = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/schedules`);
      setSchedules(response.data.schedules || []);
    } catch (error) {
      console.error('Failed to fetch schedules');
    }
  };

  const fetchReportHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/history`);
      setReportHistory(response.data.reports || []);
    } catch (error) {
      console.error('Failed to fetch report history');
    } finally {
      setLoadingHistory(false);
    }
  };

  const openReportConfig = (reportType) => {
    setSelectedReportType(reportType);
    setReportConfig({ ...reportConfig, report_type: reportType.id });
    setShowConfigDialog(true);
    setReportPreview(null);
  };

  const generatePreview = async () => {
    setLoadingPreview(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/reports/preview`, reportConfig);
      setReportPreview(response.data);
    } catch (error) {
      toast.error('Failed to generate preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownloadReport = async (format) => {
    setGenerating(true);
    try {
      const response = await axios.post(
        `${API}/tenant/${tenantId}/reports/generate-advanced`,
        { ...reportConfig, format },
        { responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const ext = format === 'excel' ? 'xlsx' : format;
      link.setAttribute('download', `${reportConfig.report_type}_report.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success(`Downloaded ${format.toUpperCase()} report`);
      setShowConfigDialog(false);
      fetchReportHistory();
    } catch (error) {
      toast.error('Download failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleQuickDownload = async (format) => {
    setGenerating(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/download/${format}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const ext = format === 'excel' ? 'xlsx' : format;
      link.setAttribute('download', `report.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Downloaded ${format.toUpperCase()} report`);
    } catch (error) {
      toast.error('Download failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateSchedule = async () => {
    if (!newSchedule.name) {
      toast.error('Please enter a schedule name');
      return;
    }
    setCreating(true);
    try {
      await axios.post(`${API}/tenant/${tenantId}/schedules`, newSchedule);
      toast.success('Schedule created!');
      setNewSchedule({ 
        name: '', 
        report_type: 'sales_performance',
        frequency: 'weekly', 
        format: 'pdf', 
        email_recipients: '',
        include_charts: true
      });
      fetchSchedules();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create schedule');
    } finally {
      setCreating(false);
    }
  };

  const toggleSchedule = async (id, enabled) => {
    try {
      await axios.put(`${API}/tenant/${tenantId}/schedules/${id}`, { enabled: !enabled });
      fetchSchedules();
      toast.success(enabled ? 'Schedule disabled' : 'Schedule enabled');
    } catch (error) {
      toast.error('Failed to update schedule');
    }
  };

  const deleteSchedule = async (id) => {
    try {
      await axios.delete(`${API}/tenant/${tenantId}/schedules/${id}`);
      fetchSchedules();
      toast.success('Schedule deleted');
    } catch (error) {
      toast.error('Failed to delete schedule');
    }
  };

  const runScheduleNow = async (schedule) => {
    try {
      toast.info('Generating report...');
      await axios.post(`${API}/tenant/${tenantId}/reports/schedule/${schedule.id}/run`);
      toast.success('Report generated and sent!');
    } catch (error) {
      toast.error('Failed to run schedule');
    }
  };

  const getColorClasses = (color) => {
    const colors = {
      cyan: 'border-cyan-500/30 hover:border-cyan-500 bg-cyan-500/5',
      emerald: 'border-emerald-500/30 hover:border-emerald-500 bg-emerald-500/5',
      purple: 'border-purple-500/30 hover:border-purple-500 bg-purple-500/5',
      amber: 'border-amber-500/30 hover:border-amber-500 bg-amber-500/5',
      blue: 'border-blue-500/30 hover:border-blue-500 bg-blue-500/5',
      pink: 'border-pink-500/30 hover:border-pink-500 bg-pink-500/5'
    };
    return colors[color] || colors.cyan;
  };

  const getIconColorClass = (color) => {
    const colors = {
      cyan: 'text-cyan-500',
      emerald: 'text-emerald-500',
      purple: 'text-purple-500',
      amber: 'text-amber-500',
      blue: 'text-blue-500',
      pink: 'text-pink-500'
    };
    return colors[color] || colors.cyan;
  };

  return (
    <div className="space-y-6" data-testid="reports-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Reports</h1>
          <p className="text-slate-400 mt-1">Generate, schedule, and manage business reports</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="generate" className="data-[state=active]:bg-cyan-600">
            <FileText className="w-4 h-4 mr-2" />Generate
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="data-[state=active]:bg-cyan-600">
            <Calendar className="w-4 h-4 mr-2" />Scheduled
          </TabsTrigger>
          <TabsTrigger value="templates" className="data-[state=active]:bg-cyan-600">
            <Settings2 className="w-4 h-4 mr-2" />Templates
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-cyan-600">
            <History className="w-4 h-4 mr-2" />History
          </TabsTrigger>
        </TabsList>

        {/* Generate Tab */}
        <TabsContent value="generate" className="space-y-6">
          {/* Report Types Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {REPORT_TYPES.map((report) => {
              const Icon = report.icon;
              return (
                <Card 
                  key={report.id}
                  className={`bg-slate-900 border cursor-pointer transition-all ${getColorClasses(report.color)}`}
                  onClick={() => openReportConfig(report)}
                  data-testid={`report-card-${report.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className={`p-3 rounded-lg bg-slate-800 ${getIconColorClass(report.color)}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-white mt-4">{report.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">{report.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Quick Download Section */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white text-lg">Quick Export</CardTitle>
              <CardDescription>Download all data in your preferred format</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => handleQuickDownload('pdf')}
                  disabled={generating}
                  className="bg-red-600 hover:bg-red-500"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  PDF Report
                </Button>
                <Button
                  onClick={() => handleQuickDownload('csv')}
                  disabled={generating}
                  className="bg-emerald-600 hover:bg-emerald-500"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  CSV Export
                </Button>
                <Button
                  onClick={() => handleQuickDownload('excel')}
                  disabled={generating}
                  className="bg-blue-600 hover:bg-blue-500"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  Excel Report
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Scheduled Tab */}
        <TabsContent value="scheduled" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Create Schedule */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Create Schedule</CardTitle>
                <CardDescription>Set up automated reports</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Schedule Name</Label>
                  <Input
                    value={newSchedule.name}
                    onChange={(e) => setNewSchedule({ ...newSchedule, name: e.target.value })}
                    placeholder="Weekly Sales Summary"
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Report Type</Label>
                  <Select 
                    value={newSchedule.report_type} 
                    onValueChange={(v) => setNewSchedule({ ...newSchedule, report_type: v })}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {REPORT_TYPES.map((r) => (
                        <SelectItem key={r.id} value={r.id} className="text-white">{r.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Frequency</Label>
                  <Select 
                    value={newSchedule.frequency} 
                    onValueChange={(v) => setNewSchedule({ ...newSchedule, frequency: v })}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="daily" className="text-white">Daily</SelectItem>
                      <SelectItem value="weekly" className="text-white">Weekly</SelectItem>
                      <SelectItem value="monthly" className="text-white">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Format</Label>
                  <Select 
                    value={newSchedule.format} 
                    onValueChange={(v) => setNewSchedule({ ...newSchedule, format: v })}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="pdf" className="text-white">PDF</SelectItem>
                      <SelectItem value="csv" className="text-white">CSV</SelectItem>
                      <SelectItem value="excel" className="text-white">Excel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Email Recipients</Label>
                  <Input
                    value={newSchedule.email_recipients}
                    onChange={(e) => setNewSchedule({ ...newSchedule, email_recipients: e.target.value })}
                    placeholder="email@example.com, email2@example.com"
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                  <p className="text-xs text-slate-500">Separate multiple emails with commas</p>
                </div>
                
                <div className="flex items-center justify-between">
                  <Label className="text-slate-300">Include Charts</Label>
                  <Switch
                    checked={newSchedule.include_charts}
                    onCheckedChange={(v) => setNewSchedule({ ...newSchedule, include_charts: v })}
                  />
                </div>
                
                <Button
                  onClick={handleCreateSchedule}
                  disabled={creating}
                  className="w-full bg-cyan-600 hover:bg-cyan-500"
                >
                  {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calendar className="mr-2 h-4 w-4" />}
                  Create Schedule
                </Button>
              </CardContent>
            </Card>

            {/* Schedules List */}
            <Card className="lg:col-span-2 bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Active Schedules</CardTitle>
                <CardDescription>Manage your automated reports</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {schedules.length === 0 ? (
                  <div className="py-12 text-center text-slate-500">
                    <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No scheduled reports yet</p>
                    <p className="text-sm">Create a schedule to automate your reports</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800">
                        <TableHead className="text-slate-400">Name</TableHead>
                        <TableHead className="text-slate-400">Type</TableHead>
                        <TableHead className="text-slate-400">Frequency</TableHead>
                        <TableHead className="text-slate-400">Format</TableHead>
                        <TableHead className="text-slate-400">Status</TableHead>
                        <TableHead className="text-slate-400 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {schedules.map((schedule) => (
                        <TableRow key={schedule.id} className="border-slate-800">
                          <TableCell className="text-white font-medium">{schedule.name}</TableCell>
                          <TableCell className="text-slate-300">
                            {REPORT_TYPES.find(r => r.id === schedule.report_type)?.name || schedule.report_type}
                          </TableCell>
                          <TableCell className="text-slate-300 capitalize">{schedule.frequency}</TableCell>
                          <TableCell className="text-slate-300 uppercase">{schedule.format}</TableCell>
                          <TableCell>
                            <Switch
                              checked={schedule.enabled}
                              onCheckedChange={() => toggleSchedule(schedule.id, schedule.enabled)}
                            />
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => runScheduleNow(schedule)}
                              className="text-cyan-400 hover:text-cyan-300"
                              title="Run Now"
                            >
                              <Play className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteSchedule(schedule.id)}
                              className="text-red-400 hover:text-red-300"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {REPORT_TYPES.map((report) => {
              const Icon = report.icon;
              return (
                <Card key={report.id} className="bg-slate-900 border-slate-800">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg bg-slate-800 ${getIconColorClass(report.color)}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle className="text-white text-base">{report.name}</CardTitle>
                        <CardDescription className="text-xs">{report.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Sections Included:</span>
                        <Badge variant="outline" className="border-slate-700">5</Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Charts:</span>
                        <Badge variant="outline" className="border-slate-700">3</Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Tables:</span>
                        <Badge variant="outline" className="border-slate-700">4</Badge>
                      </div>
                      <Button 
                        variant="outline" 
                        className="w-full border-slate-700 text-white mt-2"
                        onClick={() => openReportConfig(report)}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        Use Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white">Report History</CardTitle>
                <CardDescription>Previously generated reports</CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={fetchReportHistory}
                className="border-slate-700"
              >
                <History className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {loadingHistory ? (
                <div className="py-12 text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-cyan-500" />
                </div>
              ) : reportHistory.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No reports generated yet</p>
                  <p className="text-sm">Generate a report to see it here</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-400">Report Type</TableHead>
                      <TableHead className="text-slate-400">Generated</TableHead>
                      <TableHead className="text-slate-400">Format</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportHistory.map((report, idx) => (
                      <TableRow key={report.id || idx} className="border-slate-800">
                        <TableCell className="text-white">
                          {REPORT_TYPES.find(r => r.id === report.type)?.name || report.type || 'Summary'}
                        </TableCell>
                        <TableCell className="text-slate-300">
                          {report.generated_at ? new Date(report.generated_at).toLocaleString() : 'N/A'}
                        </TableCell>
                        <TableCell className="text-slate-300 uppercase">
                          {report.format || 'PDF'}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Completed
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Report Configuration Dialog */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedReportType && (
                <>
                  <div className={`p-2 rounded-lg bg-slate-800 ${getIconColorClass(selectedReportType.color)}`}>
                    <selectedReportType.icon className="w-5 h-5" />
                  </div>
                  {selectedReportType.name} Report
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Configure your report parameters and download
            </DialogDescription>
          </DialogHeader>

          <div className="grid md:grid-cols-2 gap-6 mt-4">
            {/* Configuration Panel */}
            <div className="space-y-4">
              <h3 className="font-semibold text-white">Report Parameters</h3>
              
              <div className="space-y-2">
                <Label className="text-slate-300">Time Period</Label>
                <Select 
                  value={reportConfig.period} 
                  onValueChange={(v) => setReportConfig({ ...reportConfig, period: v })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="current_month" className="text-white">Current Month</SelectItem>
                    <SelectItem value="last_month" className="text-white">Last Month</SelectItem>
                    <SelectItem value="current_quarter" className="text-white">Current Quarter</SelectItem>
                    <SelectItem value="ytd" className="text-white">Year to Date</SelectItem>
                    <SelectItem value="last_year" className="text-white">Last Year</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Compare With</Label>
                <Select 
                  value={reportConfig.compare_with} 
                  onValueChange={(v) => setReportConfig({ ...reportConfig, compare_with: v })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="previous_month" className="text-white">Previous Month</SelectItem>
                    <SelectItem value="same_month_last_year" className="text-white">Same Month Last Year</SelectItem>
                    <SelectItem value="previous_quarter" className="text-white">Previous Quarter</SelectItem>
                    <SelectItem value="none" className="text-white">No Comparison</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Region</Label>
                <Select 
                  value={reportConfig.region} 
                  onValueChange={(v) => setReportConfig({ ...reportConfig, region: v })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="all" className="text-white">All Regions</SelectItem>
                    {regions.map((r) => (
                      <SelectItem key={r} value={r} className="text-white">{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Brand</Label>
                <Select 
                  value={reportConfig.brand} 
                  onValueChange={(v) => setReportConfig({ ...reportConfig, brand: v })}
                >
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="all" className="text-white">All Brands</SelectItem>
                    {brands.map((b) => (
                      <SelectItem key={b} value={b} className="text-white">{b}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-slate-300">Include Charts</Label>
                <Switch
                  checked={reportConfig.include_charts}
                  onCheckedChange={(v) => setReportConfig({ ...reportConfig, include_charts: v })}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-slate-300">Include Recommendations</Label>
                <Switch
                  checked={reportConfig.include_recommendations}
                  onCheckedChange={(v) => setReportConfig({ ...reportConfig, include_recommendations: v })}
                />
              </div>

              <Button
                onClick={generatePreview}
                disabled={loadingPreview}
                variant="outline"
                className="w-full border-slate-700 text-white"
              >
                {loadingPreview ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
                Preview Report
              </Button>
            </div>

            {/* Preview Panel */}
            <div className="space-y-4">
              <h3 className="font-semibold text-white">Report Preview</h3>
              
              {loadingPreview ? (
                <div className="h-64 flex items-center justify-center bg-slate-800 rounded-lg">
                  <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
                </div>
              ) : reportPreview ? (
                <div className="bg-slate-800 rounded-lg p-4 space-y-4">
                  {/* Summary Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-slate-700 rounded-lg text-center">
                      <p className="text-2xl font-bold text-cyan-400">
                        {reportPreview.total_sales?.toLocaleString() || '0'}
                      </p>
                      <p className="text-xs text-slate-400">Total Sales</p>
                    </div>
                    <div className="p-3 bg-slate-700 rounded-lg text-center">
                      <p className="text-2xl font-bold text-emerald-400">
                        {reportPreview.growth_rate || '0'}%
                      </p>
                      <p className="text-xs text-slate-400">Growth Rate</p>
                    </div>
                  </div>
                  
                  {/* Top Items */}
                  {reportPreview.top_items && (
                    <div>
                      <p className="text-sm font-medium text-slate-300 mb-2">Top Performers</p>
                      <div className="space-y-2">
                        {reportPreview.top_items.slice(0, 3).map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm">
                            <span className="text-slate-400">{idx + 1}. {item.name}</span>
                            <span className="text-white font-medium">{item.value?.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <p className="text-xs text-slate-500 text-center">
                    Full report will include detailed tables and charts
                  </p>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center bg-slate-800 rounded-lg text-slate-500">
                  <div className="text-center">
                    <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Click "Preview Report" to see summary</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Download Buttons */}
          <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t border-slate-700">
            <Button
              onClick={() => handleDownloadReport('pdf')}
              disabled={generating}
              className="flex-1 bg-red-600 hover:bg-red-500"
            >
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download PDF
            </Button>
            <Button
              onClick={() => handleDownloadReport('csv')}
              disabled={generating}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500"
            >
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download CSV
            </Button>
            <Button
              onClick={() => handleDownloadReport('excel')}
              disabled={generating}
              className="flex-1 bg-blue-600 hover:bg-blue-500"
            >
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download Excel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
