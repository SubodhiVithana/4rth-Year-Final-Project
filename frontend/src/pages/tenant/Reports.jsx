import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { FileText, Calendar, Download, Loader2, Trash2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Reports() {
  const { tenantId } = useParams();
  
  const [generating, setGenerating] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [newSchedule, setNewSchedule] = useState({
    name: '',
    frequency: 'weekly',
    format: 'pdf',
    report_type: 'summary'
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchSchedules();
  }, [tenantId]);

  const fetchSchedules = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/schedules`);
      setSchedules(response.data.schedules || []);
    } catch (error) {
      console.error('Failed to fetch schedules');
    }
  };

  const handleGenerateReport = async (format) => {
    setGenerating(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/download/${format}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report.${format}`);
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
      setNewSchedule({ name: '', frequency: 'weekly', format: 'pdf', report_type: 'summary' });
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

  return (
    <div className="space-y-6" data-testid="reports-page">
      <div>
        <h1 className="text-3xl font-bold text-white">Reports</h1>
        <p className="text-slate-400 mt-1">Generate and schedule reports</p>
      </div>

      <Tabs defaultValue="generate" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="generate" className="data-[state=active]:bg-cyan-600">
            <FileText className="w-4 h-4 mr-2" />Generate
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="data-[state=active]:bg-cyan-600">
            <Calendar className="w-4 h-4 mr-2" />Scheduled
          </TabsTrigger>
        </TabsList>

        {/* Generate Tab */}
        <TabsContent value="generate">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-slate-900 border-slate-800 hover:border-cyan-500/50 transition-all">
              <CardHeader>
                <CardTitle className="text-white">PDF Report</CardTitle>
                <CardDescription>Formatted document with charts</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => handleGenerateReport('pdf')}
                  disabled={generating}
                  className="w-full bg-red-600 hover:bg-red-500"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  Download PDF
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800 hover:border-emerald-500/50 transition-all">
              <CardHeader>
                <CardTitle className="text-white">CSV Export</CardTitle>
                <CardDescription>Raw data for spreadsheets</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => handleGenerateReport('csv')}
                  disabled={generating}
                  className="w-full bg-emerald-600 hover:bg-emerald-500"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  Download CSV
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800 hover:border-blue-500/50 transition-all">
              <CardHeader>
                <CardTitle className="text-white">Excel Report</CardTitle>
                <CardDescription>Formatted Excel workbook</CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => handleGenerateReport('excel')}
                  disabled={generating}
                  className="w-full bg-blue-600 hover:bg-blue-500"
                >
                  {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  Download Excel
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Scheduled Tab */}
        <TabsContent value="scheduled">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Create Schedule */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Create Schedule</CardTitle>
                <CardDescription>Set up automated reports</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Report Name</Label>
                  <Input
                    value={newSchedule.name}
                    onChange={(e) => setNewSchedule({ ...newSchedule, name: e.target.value })}
                    placeholder="Weekly Sales Summary"
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-300">Frequency</Label>
                  <Select value={newSchedule.frequency} onValueChange={(v) => setNewSchedule({ ...newSchedule, frequency: v })}>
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
                  <Select value={newSchedule.format} onValueChange={(v) => setNewSchedule({ ...newSchedule, format: v })}>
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
              </CardHeader>
              <CardContent className="p-0">
                {schedules.length === 0 ? (
                  <div className="py-12 text-center text-slate-500">
                    No scheduled reports yet
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800">
                        <TableHead className="text-slate-400">Name</TableHead>
                        <TableHead className="text-slate-400">Frequency</TableHead>
                        <TableHead className="text-slate-400">Format</TableHead>
                        <TableHead className="text-slate-400">Status</TableHead>
                        <TableHead className="text-slate-400 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {schedules.map((schedule) => (
                        <TableRow key={schedule.id} className="border-slate-800">
                          <TableCell className="text-white">{schedule.name}</TableCell>
                          <TableCell className="text-slate-300 capitalize">{schedule.frequency}</TableCell>
                          <TableCell className="text-slate-300 uppercase">{schedule.format}</TableCell>
                          <TableCell>
                            <Switch
                              checked={schedule.enabled}
                              onCheckedChange={() => toggleSchedule(schedule.id, schedule.enabled)}
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteSchedule(schedule.id)}
                              className="text-red-400 hover:text-red-300"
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
      </Tabs>
    </div>
  );
}
