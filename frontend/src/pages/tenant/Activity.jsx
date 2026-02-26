import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { History, LogIn, Upload, LineChart, Boxes, TestTube, FileText, Globe, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const actionIcons = {
  login: LogIn,
  upload: Upload,
  ml_training: LineChart,
  combo_analysis: Boxes,
  ab_test: TestTube,
  report_generate: FileText,
  report_download: FileText,
  federated_round: Globe,
  signup: LogIn,
  key_reissue: History
};

const actionColors = {
  login: 'text-emerald-500',
  upload: 'text-cyan-500',
  ml_training: 'text-purple-500',
  combo_analysis: 'text-amber-500',
  ab_test: 'text-pink-500',
  report_generate: 'text-blue-500',
  report_download: 'text-blue-500',
  federated_round: 'text-emerald-500'
};

export default function Activity() {
  const { tenantId } = useParams();
  
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 0 });

  useEffect(() => {
    fetchLogs();
  }, [tenantId, actionFilter, pagination.page]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', pagination.page);
      params.append('page_size', 20);
      if (actionFilter) params.append('action_type', actionFilter);

      const response = await axios.get(`${API}/tenant/${tenantId}/activity?${params}`);
      setLogs(response.data.logs);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        total_pages: response.data.pagination.total_pages
      }));
    } catch (error) {
      toast.error('Failed to fetch activity logs');
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  return (
    <div className="space-y-6" data-testid="activity-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Activity Log</h1>
          <p className="text-slate-400 mt-1">Audit trail of user actions</p>
        </div>
        <Button variant="outline" className="border-slate-700 text-white" onClick={fetchLogs}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-48 bg-slate-900 border-slate-700 text-white">
            <SelectValue placeholder="All Actions" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700">
            <SelectItem value="" className="text-white">All Actions</SelectItem>
            <SelectItem value="login" className="text-white">Login</SelectItem>
            <SelectItem value="upload" className="text-white">Upload</SelectItem>
            <SelectItem value="ml_training" className="text-white">ML Training</SelectItem>
            <SelectItem value="combo_analysis" className="text-white">Combo Analysis</SelectItem>
            <SelectItem value="ab_test" className="text-white">A/B Test</SelectItem>
            <SelectItem value="report_generate" className="text-white">Report Generate</SelectItem>
            <SelectItem value="federated_round" className="text-white">Federated Round</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Timeline */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-8 text-slate-500">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="text-center py-8 text-slate-500">No activity logs found</div>
          ) : (
            <div className="space-y-4">
              {logs.map((log, i) => {
                const Icon = actionIcons[log.action] || History;
                const colorClass = actionColors[log.action] || 'text-slate-400';
                
                return (
                  <div 
                    key={i} 
                    className="flex items-start gap-4 p-4 bg-slate-800 rounded-lg hover:bg-slate-750 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-lg bg-slate-700 flex items-center justify-center ${colorClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-white font-medium capitalize">
                          {log.action.replace(/_/g, ' ')}
                        </h4>
                        <span className="text-slate-500 text-sm">
                          {formatTimestamp(log.timestamp)}
                        </span>
                      </div>
                      {log.details && Object.keys(log.details).length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {Object.entries(log.details).map(([key, value]) => (
                            <span 
                              key={key} 
                              className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300"
                            >
                              {key}: {typeof value === 'number' ? value.toLocaleString() : String(value)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-800">
              <p className="text-slate-400 text-sm">
                Page {pagination.page} of {pagination.total_pages} • {pagination.total} total
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                  className="border-slate-700 text-white"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                  className="border-slate-700 text-white"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
