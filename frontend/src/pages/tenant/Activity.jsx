import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { 
  History, Filter, ChevronLeft, ChevronRight, LogIn, Upload, LineChart, 
  Download, Key, RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const actionTypes = ['All', 'login', 'upload', 'training', 'federated_round', 'report_generate', 'report_download', 'key_reissue'];

const actionIcons = {
  login: LogIn,
  signup: LogIn,
  upload: Upload,
  training: LineChart,
  federated_round: RefreshCw,
  report_generate: Download,
  report_download: Download,
  key_reissue: Key
};

const actionColors = {
  login: 'border-sky-500 text-sky-400',
  signup: 'border-sky-500 text-sky-400',
  upload: 'border-emerald-500 text-emerald-400',
  training: 'border-purple-500 text-purple-400',
  federated_round: 'border-orange-500 text-orange-400',
  report_generate: 'border-yellow-500 text-yellow-400',
  report_download: 'border-yellow-500 text-yellow-400',
  key_reissue: 'border-red-500 text-red-400'
};

export default function Activity() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    fetchActivityLogs();
  }, [tenantId, pagination.page, filter]);

  const fetchActivityLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.pageSize
      });
      
      if (filter && filter !== 'All') {
        params.append('action_type', filter);
      }

      const response = await axios.get(`${API}/tenant/${tenantId}/activity?${params}`);
      setLogs(response.data.logs || []);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.total_pages
      }));
    } catch (error) {
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  const formatDetails = (details) => {
    if (!details || Object.keys(details).length === 0) return '-';
    return Object.entries(details)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
  };

  return (
    <div className="space-y-6" data-testid="activity-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('activityLog')}
        </h1>
        <p className="text-neutral-400 mt-1">Audit trail of all activities in this workspace</p>
      </div>

      {/* Filters */}
      <Card className="bg-neutral-900/80 border-white/5">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-neutral-500" />
            <Select value={filter} onValueChange={(v) => { setFilter(v); setPagination(p => ({...p, page: 1})); }}>
              <SelectTrigger className="w-48 bg-black/50 border-white/10 text-white" data-testid="action-filter">
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent className="bg-neutral-900 border-white/10">
                {actionTypes.map(type => (
                  <SelectItem key={type} value={type} className="text-white hover:bg-white/10">
                    {type === 'All' ? 'All Actions' : type.replace('_', ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-neutral-400 text-sm ml-auto">
              {pagination.total} total events
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Activity Table */}
      <Card className="bg-neutral-900/80 border-white/5">
        <CardHeader>
          <CardTitle className="font-heading text-lg flex items-center gap-2">
            <History className="w-5 h-5 text-sky-500" />
            Activity Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="spinner" />
            </div>
          ) : (
            <>
              <div className="rounded-sm border border-white/10 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="border-white/10 bg-neutral-800">
                      <TableHead className="text-neutral-400 font-medium uppercase text-xs tracking-wider">Timestamp</TableHead>
                      <TableHead className="text-neutral-400 font-medium uppercase text-xs tracking-wider">Action</TableHead>
                      <TableHead className="text-neutral-400 font-medium uppercase text-xs tracking-wider">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.length > 0 ? (
                      logs.map((log) => {
                        const Icon = actionIcons[log.action] || History;
                        return (
                          <TableRow key={log.id} className="border-white/5 hover:bg-white/5">
                            <TableCell className="text-neutral-300 font-mono text-sm">
                              {new Date(log.timestamp).toLocaleString()}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={actionColors[log.action] || 'border-neutral-500 text-neutral-400'}>
                                <Icon className="w-3 h-3 mr-1" />
                                {log.action?.replace('_', ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-neutral-400 text-sm">
                              {formatDetails(log.details)}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={3} className="h-24 text-center text-neutral-400">
                          No activity logs found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <p className="text-neutral-400 text-sm">
                  Page {pagination.page} of {pagination.totalPages || 1}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-white/20 text-white"
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                    disabled={pagination.page <= 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-white/20 text-white"
                    onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                    disabled={pagination.page >= pagination.totalPages}
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
