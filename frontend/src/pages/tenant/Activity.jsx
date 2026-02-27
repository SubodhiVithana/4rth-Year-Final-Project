import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { 
  History, LogIn, Upload, LineChart, Boxes, TestTube, FileText, Globe, 
  RefreshCw, ChevronLeft, ChevronRight, Loader2, Clock, Activity as ActivityIcon
} from 'lucide-react';
import { toast } from 'sonner';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

const actionIcons = {
  login: LogIn,
  signup: LogIn,
  upload: Upload,
  upload_chunked: Upload,
  ml_training: LineChart,
  ml_training_advanced: LineChart,
  combo_analysis: Boxes,
  ab_test: TestTube,
  report_generate: FileText,
  report_download: FileText,
  federated_round: Globe,
  federated_local_train: Globe,
  key_reissue: History,
  experiment_created: TestTube,
  experiment_run: TestTube,
  email_settings_updated: FileText
};

const actionColors = {
  login: 'text-emerald-500 bg-emerald-500/20',
  signup: 'text-emerald-500 bg-emerald-500/20',
  upload: 'text-cyan-500 bg-cyan-500/20',
  upload_chunked: 'text-cyan-500 bg-cyan-500/20',
  ml_training: 'text-purple-500 bg-purple-500/20',
  ml_training_advanced: 'text-purple-500 bg-purple-500/20',
  combo_analysis: 'text-amber-500 bg-amber-500/20',
  ab_test: 'text-pink-500 bg-pink-500/20',
  report_generate: 'text-blue-500 bg-blue-500/20',
  report_download: 'text-blue-500 bg-blue-500/20',
  federated_round: 'text-emerald-500 bg-emerald-500/20',
  federated_local_train: 'text-emerald-500 bg-emerald-500/20',
  key_reissue: 'text-amber-500 bg-amber-500/20',
  experiment_created: 'text-violet-500 bg-violet-500/20',
  experiment_run: 'text-violet-500 bg-violet-500/20',
  email_settings_updated: 'text-slate-400 bg-slate-500/20'
};

const actionLabels = {
  login: 'User Login',
  signup: 'User Signup',
  upload: 'Data Upload',
  upload_chunked: 'Chunked Upload',
  ml_training: 'ML Training',
  ml_training_advanced: 'Advanced ML Training',
  combo_analysis: 'Combo Analysis',
  ab_test: 'A/B Test',
  report_generate: 'Report Generated',
  report_download: 'Report Downloaded',
  federated_round: 'Federated Round',
  federated_local_train: 'Local Model Training',
  key_reissue: 'Key Re-issued',
  experiment_created: 'Experiment Created',
  experiment_run: 'Experiment Run',
  email_settings_updated: 'Email Settings Updated'
};

export default function Activity() {
  const { tenantId } = useParams();
  
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionFilter, setActionFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 0 });

  useEffect(() => {
    fetchLogs();
  }, [tenantId, actionFilter, pagination.page]);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append('page', pagination.page);
      params.append('page_size', 20);
      if (actionFilter && actionFilter !== 'all') params.append('action_type', actionFilter);

      const response = await axios.get(`${API}/tenant/${tenantId}/activity?${params}`);
      setLogs(response.data.logs || []);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination?.total || 0,
        total_pages: response.data.pagination?.total_pages || 0
      }));
    } catch (error) {
      console.error('Failed to fetch activity logs:', error);
      setError('Failed to load activity logs');
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const formatFullDate = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="space-y-6" data-testid="activity-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Activity Log</h1>
          <p className="text-slate-400 mt-1">Audit trail of user actions and system events</p>
        </div>
        <Button variant="outline" className="border-slate-700 text-white" onClick={fetchLogs}>
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-4">
          <div className="flex gap-4 items-center">
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-56 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="all" className="text-white">All Actions</SelectItem>
                <SelectItem value="login" className="text-white">Login</SelectItem>
                <SelectItem value="signup" className="text-white">Signup</SelectItem>
                <SelectItem value="upload" className="text-white">Data Upload</SelectItem>
                <SelectItem value="ml_training" className="text-white">ML Training</SelectItem>
                <SelectItem value="combo_analysis" className="text-white">Combo Analysis</SelectItem>
                <SelectItem value="ab_test" className="text-white">A/B Test</SelectItem>
                <SelectItem value="report_generate" className="text-white">Report Generate</SelectItem>
                <SelectItem value="federated_round" className="text-white">Federated Round</SelectItem>
                <SelectItem value="experiment_run" className="text-white">Experiment Run</SelectItem>
              </SelectContent>
            </Select>
            <div className="text-slate-400 text-sm">
              {pagination.total} total activities
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-16">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-cyan-500 mb-2" />
              <span className="text-slate-500">Loading activity logs...</span>
            </div>
          ) : error ? (
            <div className="text-center py-16">
              <ActivityIcon className="w-12 h-12 mx-auto text-red-500 mb-4" />
              <p className="text-red-400">{error}</p>
              <Button variant="outline" className="mt-4" onClick={fetchLogs}>
                Try Again
              </Button>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-16">
              <Clock className="w-12 h-12 mx-auto text-slate-600 mb-4" />
              <p className="text-slate-400 text-lg font-medium mb-2">No Activity Yet</p>
              <p className="text-slate-500 text-sm">Activities will appear here as you use the platform</p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log, i) => {
                const Icon = actionIcons[log.action] || History;
                const colorClass = actionColors[log.action] || 'text-slate-400 bg-slate-500/20';
                const label = actionLabels[log.action] || log.action?.replace(/_/g, ' ');
                
                return (
                  <div 
                    key={log.id || i} 
                    className="flex items-start gap-4 p-4 bg-slate-800 rounded-lg hover:bg-slate-750 transition-colors"
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className="text-white font-medium capitalize">
                          {label}
                        </h4>
                        <span className="text-slate-500 text-sm" title={formatFullDate(log.timestamp)}>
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
                              <span className="text-slate-500">{key}:</span>{' '}
                              {typeof value === 'number' ? value.toLocaleString() : String(value)}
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
                Page {pagination.page} of {pagination.total_pages}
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
