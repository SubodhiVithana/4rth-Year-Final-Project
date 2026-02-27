import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Search, Download, Filter, X, ChevronLeft, ChevronRight, Loader2, Database, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '../../components/ui/alert';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function Drilldown() {
  const { tenantId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [data, setData] = useState([]);
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, total: 0, total_pages: 0 });
  
  const [region, setRegion] = useState(searchParams.get('region') || '');
  const [brand, setBrand] = useState(searchParams.get('brand') || '');
  const [zone, setZone] = useState('');
  const [year, setYear] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchFilters();
  }, [tenantId]);

  useEffect(() => {
    fetchData();
  }, [tenantId, region, brand, zone, year, search, pagination.page]);

  const fetchFilters = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/filters`);
      setFilters(response.data);
    } catch (error) {
      console.error('Failed to fetch filters:', error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.append('page', pagination.page);
      params.append('page_size', 20);
      if (region) params.append('region', region);
      if (brand) params.append('brand', brand);
      if (zone) params.append('zone', zone);
      if (year) params.append('year', year);
      if (search) params.append('search', search);

      const response = await axios.get(`${API}/tenant/${tenantId}/sales/details?${params}`);
      setData(response.data.data || []);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination?.total || 0,
        total_pages: response.data.pagination?.total_pages || 0
      }));
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setError('Failed to load data. Please try again.');
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setRegion('');
    setBrand('');
    setZone('');
    setYear('');
    setSearch('');
    setSearchParams({});
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const downloadCSV = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/download/csv`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'sales_data.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Downloaded CSV');
    } catch (error) {
      toast.error('Download failed - no data available');
    }
  };

  const downloadPDF = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/download/pdf`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'sales_report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Downloaded PDF');
    } catch (error) {
      toast.error('Download failed - no data available');
    }
  };

  return (
    <div className="space-y-6" data-testid="drilldown-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Drill-down Analytics</h1>
          <p className="text-slate-400 mt-1">Filter and explore your sales data</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-slate-700 text-white" onClick={downloadCSV}>
            <Download className="w-4 h-4 mr-2" />CSV
          </Button>
          <Button variant="outline" className="border-slate-700 text-white" onClick={downloadPDF}>
            <Download className="w-4 h-4 mr-2" />PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products, customers..."
                  className="pl-10 bg-slate-800 border-slate-700 text-white"
                />
              </div>
            </div>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="all" className="text-white">All Regions</SelectItem>
                {filters?.regions?.map(r => (
                  <SelectItem key={r} value={r} className="text-white">{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={brand} onValueChange={setBrand}>
              <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Brand" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="all" className="text-white">All Brands</SelectItem>
                {filters?.brands?.map(b => (
                  <SelectItem key={b} value={b} className="text-white">{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={zone} onValueChange={setZone}>
              <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Zone" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="all" className="text-white">All Zones</SelectItem>
                {filters?.zones?.map(z => (
                  <SelectItem key={z} value={z} className="text-white">{z}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-32 bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="all" className="text-white">All Years</SelectItem>
                {filters?.years?.map(y => (
                  <SelectItem key={y} value={String(y)} className="text-white">{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" onClick={clearFilters} className="text-slate-400">
              <X className="w-4 h-4 mr-1" />Clear
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="flex gap-4">
        <div className="px-4 py-2 bg-slate-900 border border-slate-800 rounded-lg">
          <span className="text-slate-400 text-sm">Total Records:</span>
          <span className="text-white font-bold ml-2">{pagination.total.toLocaleString()}</span>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <Alert className="bg-red-950/30 border-red-500/30">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-300">{error}</AlertDescription>
        </Alert>
      )}

      {/* Data Table */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-800 hover:bg-transparent">
                  <TableHead className="text-slate-400">Region</TableHead>
                  <TableHead className="text-slate-400">Zone</TableHead>
                  <TableHead className="text-slate-400">Brand</TableHead>
                  <TableHead className="text-slate-400">Item</TableHead>
                  <TableHead className="text-slate-400">Dealer</TableHead>
                  <TableHead className="text-slate-400">Year</TableHead>
                  <TableHead className="text-slate-400">Month</TableHead>
                  <TableHead className="text-slate-400 text-right">Sales Qty</TableHead>
                  <TableHead className="text-slate-400 text-right">Returns</TableHead>
                  <TableHead className="text-slate-400 text-right">Net Sales</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-16">
                      <Loader2 className="w-8 h-8 animate-spin mx-auto text-cyan-500 mb-2" />
                      <span className="text-slate-500">Loading data...</span>
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-16">
                      <Database className="w-12 h-12 mx-auto text-slate-600 mb-4" />
                      <p className="text-slate-400 text-lg font-medium mb-2">No Data Available</p>
                      <p className="text-slate-500 text-sm">Upload your sales data to see analytics here</p>
                      <Button 
                        variant="outline" 
                        className="mt-4 border-cyan-500 text-cyan-400"
                        onClick={() => window.location.href = `/tenant/${tenantId}/upload`}
                      >
                        Upload Data
                      </Button>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((row, i) => (
                    <TableRow key={i} className="border-slate-800">
                      <TableCell className="text-white">{row.Region}</TableCell>
                      <TableCell className="text-slate-300">{row.Zone}</TableCell>
                      <TableCell className="text-slate-300">{row.Brand}</TableCell>
                      <TableCell className="text-slate-300 max-w-[150px] truncate">{row.ItemName}</TableCell>
                      <TableCell className="text-slate-300 max-w-[120px] truncate">{row.Debname}</TableCell>
                      <TableCell className="text-slate-300">{row.Year}</TableCell>
                      <TableCell className="text-slate-300">{row.Month}</TableCell>
                      <TableCell className="text-white text-right font-mono">{row.Sales_Qty?.toLocaleString()}</TableCell>
                      <TableCell className="text-red-400 text-right font-mono">{row.Returns_Q?.toLocaleString()}</TableCell>
                      <TableCell className="text-cyan-400 text-right font-mono font-bold">{row.Net_Sales_Qty?.toLocaleString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination.total_pages > 0 && (
            <div className="flex items-center justify-between p-4 border-t border-slate-800">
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
