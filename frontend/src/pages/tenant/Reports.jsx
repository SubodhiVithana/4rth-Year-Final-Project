import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Label } from '../../components/ui/label';
import { Input } from '../../components/ui/input';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { 
  FileText, Download, FileSpreadsheet, Loader2, Eye, TrendingUp, Package, 
  Clock, Calendar, Bell, Check, Mail, Settings, Play, Pause
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Scheduled reports (simulated)
const mockScheduledReports = [
  { id: '1', name: 'Weekly Sales Summary', frequency: 'weekly', nextRun: '2026-01-25', enabled: true, format: 'pdf' },
  { id: '2', name: 'Monthly Performance', frequency: 'monthly', nextRun: '2026-02-01', enabled: true, format: 'excel' },
];

export default function Reports() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState(null);
  const [downloading, setDownloading] = useState(null);
  const [scheduledReports, setScheduledReports] = useState(mockScheduledReports);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    name: '',
    frequency: 'weekly',
    format: 'pdf',
    email: ''
  });
  const [reportHistory, setReportHistory] = useState([]);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/reports/generate`, {
        tenant_id: tenantId,
        report_type: 'summary'
      });
      setReport(response.data);
      
      // Add to history
      setReportHistory(prev => [{
        id: response.data.id,
        type: 'summary',
        generated_at: response.data.generated_at,
        company: response.data.company_name
      }, ...prev.slice(0, 9)]);
      
      toast.success('Report generated successfully!');
    } catch (error) {
      toast.error('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (format) => {
    setDownloading(format);
    try {
      const response = await axios.get(
        `${API}/tenant/${tenantId}/reports/download/${format}`,
        { responseType: 'blob' }
      );
      
      const url = URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report-${tenantId}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} downloaded successfully!`);
    } catch (error) {
      toast.error(`Failed to download ${format.toUpperCase()}`);
    } finally {
      setDownloading(null);
    }
  };

  const handleToggleSchedule = (id) => {
    setScheduledReports(prev => prev.map(r => 
      r.id === id ? { ...r, enabled: !r.enabled } : r
    ));
    toast.success('Schedule updated');
  };

  const handleCreateSchedule = () => {
    if (!newSchedule.name) {
      toast.error('Please enter a report name');
      return;
    }
    
    const schedule = {
      id: Date.now().toString(),
      ...newSchedule,
      nextRun: getNextRunDate(newSchedule.frequency),
      enabled: true
    };
    
    setScheduledReports(prev => [...prev, schedule]);
    setShowScheduleDialog(false);
    setNewSchedule({ name: '', frequency: 'weekly', format: 'pdf', email: '' });
    toast.success('Scheduled report created! (Simulated for demo)');
  };

  const getNextRunDate = (frequency) => {
    const now = new Date();
    switch (frequency) {
      case 'daily': return new Date(now.setDate(now.getDate() + 1)).toISOString().split('T')[0];
      case 'weekly': return new Date(now.setDate(now.getDate() + 7)).toISOString().split('T')[0];
      case 'monthly': return new Date(now.setMonth(now.getMonth() + 1)).toISOString().split('T')[0];
      default: return new Date(now.setDate(now.getDate() + 7)).toISOString().split('T')[0];
    }
  };

  const deleteSchedule = (id) => {
    setScheduledReports(prev => prev.filter(r => r.id !== id));
    toast.success('Schedule deleted');
  };

  return (
    <div className="space-y-6" data-testid="reports-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('reports')}
        </h1>
        <p className="text-neutral-400 mt-1">Generate, schedule, and download sales reports</p>
      </div>

      <Tabs defaultValue="generate" className="space-y-6">
        <TabsList className="bg-neutral-900 border border-white/10">
          <TabsTrigger value="generate" className="data-[state=active]:bg-sky-600">
            <FileText className="w-4 h-4 mr-2" />
            Generate
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="data-[state=active]:bg-sky-600">
            <Clock className="w-4 h-4 mr-2" />
            Scheduled
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-sky-600">
            <Calendar className="w-4 h-4 mr-2" />
            History
          </TabsTrigger>
        </TabsList>

        {/* Generate Tab */}
        <TabsContent value="generate">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Generate Report */}
            <Card className="bg-neutral-900/80 border-white/5">
              <CardHeader>
                <CardTitle className="font-heading text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-500" />
                  Generate Report
                </CardTitle>
                <CardDescription>Create a comprehensive sales report</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-6 bg-neutral-800 rounded-sm text-center">
                  <FileText className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
                  <p className="text-neutral-400 mb-4">
                    Generate a summary report with KPIs, charts, and sales data
                  </p>
                  <Button
                    onClick={handleGenerateReport}
                    disabled={generating}
                    className="bg-sky-600 hover:bg-sky-500 font-bold uppercase tracking-wider"
                    data-testid="generate-report-btn"
                  >
                    {generating ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</>
                    ) : (
                      <><FileText className="w-4 h-4 mr-2" />{t('generateReport')}</>
                    )}
                  </Button>
                </div>

                {/* Download Options */}
                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="border-white/20 text-white h-auto py-4 flex-col hover:bg-red-950/30 hover:border-red-500/50"
                    onClick={() => handleDownload('pdf')}
                    disabled={downloading === 'pdf'}
                    data-testid="download-pdf-btn"
                  >
                    {downloading === 'pdf' ? (
                      <Loader2 className="w-8 h-8 mb-2 animate-spin" />
                    ) : (
                      <FileText className="w-8 h-8 mb-2 text-red-500" />
                    )}
                    <span>{t('downloadPDF')}</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="border-white/20 text-white h-auto py-4 flex-col hover:bg-emerald-950/30 hover:border-emerald-500/50"
                    onClick={() => handleDownload('excel')}
                    disabled={downloading === 'excel'}
                    data-testid="download-excel-btn"
                  >
                    {downloading === 'excel' ? (
                      <Loader2 className="w-8 h-8 mb-2 animate-spin" />
                    ) : (
                      <FileSpreadsheet className="w-8 h-8 mb-2 text-emerald-500" />
                    )}
                    <span>{t('downloadExcel')}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Report Preview */}
            <Card className="bg-neutral-900/80 border-white/5">
              <CardHeader>
                <CardTitle className="font-heading text-lg flex items-center gap-2">
                  <Eye className="w-5 h-5 text-orange-500" />
                  {t('reportPreview')}
                </CardTitle>
                <CardDescription>
                  {report ? `Generated: ${new Date(report.generated_at).toLocaleString()}` : 'Generate a report to see preview'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {report ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-neutral-800 rounded-sm border-l-4 border-sky-500">
                      <p className="text-neutral-400 text-xs uppercase">Company</p>
                      <p className="text-xl font-bold text-white">{report.company_name}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-neutral-800 rounded-sm">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-emerald-500" />
                          <p className="text-neutral-400 text-xs uppercase">Total Sales</p>
                        </div>
                        <p className="text-2xl font-bold text-white">
                          LKR {(report.summary.total_sales / 1000000).toFixed(1)}M
                        </p>
                      </div>
                      <div className="p-4 bg-neutral-800 rounded-sm">
                        <div className="flex items-center gap-2 mb-2">
                          <TrendingUp className="w-4 h-4 text-sky-500" />
                          <p className="text-neutral-400 text-xs uppercase">Growth</p>
                        </div>
                        <p className="text-2xl font-bold text-emerald-500">
                          +{report.summary.growth}%
                        </p>
                      </div>
                    </div>

                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <Package className="w-4 h-4 text-purple-500" />
                        <p className="text-neutral-400 text-xs uppercase">Top Products</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {report.summary.top_products.map((product, i) => (
                          <Badge key={i} variant="outline" className="border-purple-500/50 text-purple-400">
                            {product}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-emerald-300">Forecast Accuracy</span>
                        <span className="text-2xl font-bold text-emerald-400">{report.summary.forecast_accuracy}%</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
                    <p className="text-neutral-400">No report generated yet</p>
                    <p className="text-neutral-500 text-sm mt-1">Click "Generate Report" to create one</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Scheduled Reports Tab */}
        <TabsContent value="scheduled">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-heading text-lg flex items-center gap-2">
                  <Clock className="w-5 h-5 text-purple-500" />
                  Scheduled Reports
                </CardTitle>
                <CardDescription>Automate report generation and delivery</CardDescription>
              </div>
              <Button 
                onClick={() => setShowScheduleDialog(true)}
                className="bg-sky-600 hover:bg-sky-500"
                data-testid="create-schedule-btn"
              >
                <Calendar className="w-4 h-4 mr-2" />
                New Schedule
              </Button>
            </CardHeader>
            <CardContent>
              {scheduledReports.length > 0 ? (
                <div className="space-y-4">
                  {scheduledReports.map((schedule) => (
                    <div key={schedule.id} className="flex items-center justify-between p-4 bg-neutral-800 rounded-sm">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-sm flex items-center justify-center ${schedule.enabled ? 'bg-emerald-500/20' : 'bg-neutral-700'}`}>
                          {schedule.enabled ? (
                            <Play className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <Pause className="w-5 h-5 text-neutral-500" />
                          )}
                        </div>
                        <div>
                          <p className="text-white font-medium">{schedule.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="border-sky-500/50 text-sky-400 text-xs">
                              {schedule.frequency}
                            </Badge>
                            <Badge variant="outline" className={`text-xs ${schedule.format === 'pdf' ? 'border-red-500/50 text-red-400' : 'border-emerald-500/50 text-emerald-400'}`}>
                              {schedule.format.toUpperCase()}
                            </Badge>
                            <span className="text-neutral-500 text-xs">
                              Next: {schedule.nextRun}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Label className="text-neutral-400 text-sm">Enabled</Label>
                          <Switch 
                            checked={schedule.enabled}
                            onCheckedChange={() => handleToggleSchedule(schedule.id)}
                          />
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-red-400 hover:text-red-300"
                          onClick={() => deleteSchedule(schedule.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Clock className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
                  <p className="text-neutral-400">No scheduled reports</p>
                  <p className="text-neutral-500 text-sm mt-1">Create a schedule to automate report generation</p>
                </div>
              )}

              <Alert className="mt-4 bg-sky-950/30 border-sky-500/30">
                <Bell className="h-4 w-4 text-sky-500" />
                <AlertDescription className="text-sky-200 text-sm">
                  <strong>Note:</strong> Scheduled reports are simulated for demo. In production, reports would be generated and emailed automatically.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <Card className="bg-neutral-900/80 border-white/5">
            <CardHeader>
              <CardTitle className="font-heading text-lg">Report History</CardTitle>
              <CardDescription>Previously generated reports</CardDescription>
            </CardHeader>
            <CardContent>
              {reportHistory.length > 0 ? (
                <div className="space-y-2">
                  {reportHistory.map((r) => (
                    <div key={r.id} className="flex items-center justify-between p-3 bg-neutral-800 rounded-sm">
                      <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-neutral-500" />
                        <div>
                          <p className="text-white text-sm">{r.type} Report - {r.company}</p>
                          <p className="text-neutral-500 text-xs">{new Date(r.generated_at).toLocaleString()}</p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-500">Generated</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-neutral-500">
                  No reports generated yet in this session
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Schedule Dialog */}
      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent className="bg-neutral-900 border-white/10">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Create Scheduled Report</DialogTitle>
            <DialogDescription className="text-neutral-400">
              Set up automatic report generation and delivery
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-neutral-300">Report Name</Label>
              <Input
                value={newSchedule.name}
                onChange={(e) => setNewSchedule(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Weekly Sales Summary"
                className="bg-black/50 border-white/10 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-neutral-300">Frequency</Label>
                <Select value={newSchedule.frequency} onValueChange={(v) => setNewSchedule(prev => ({ ...prev, frequency: v }))}>
                  <SelectTrigger className="bg-black/50 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-white/10">
                    <SelectItem value="daily" className="text-white">Daily</SelectItem>
                    <SelectItem value="weekly" className="text-white">Weekly</SelectItem>
                    <SelectItem value="monthly" className="text-white">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-neutral-300">Format</Label>
                <Select value={newSchedule.format} onValueChange={(v) => setNewSchedule(prev => ({ ...prev, format: v }))}>
                  <SelectTrigger className="bg-black/50 border-white/10 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-white/10">
                    <SelectItem value="pdf" className="text-white">PDF</SelectItem>
                    <SelectItem value="excel" className="text-white">Excel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-neutral-300">Email (optional)</Label>
              <Input
                type="email"
                value={newSchedule.email}
                onChange={(e) => setNewSchedule(prev => ({ ...prev, email: e.target.value }))}
                placeholder="reports@company.com"
                className="bg-black/50 border-white/10 text-white"
              />
              <p className="text-neutral-500 text-xs">Leave empty to download manually</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowScheduleDialog(false)} className="text-neutral-400">
              Cancel
            </Button>
            <Button onClick={handleCreateSchedule} className="bg-sky-600 hover:bg-sky-500">
              <Check className="w-4 h-4 mr-2" />
              Create Schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
