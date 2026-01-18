import { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
} from '@tanstack/react-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { 
  Search, Download, ChevronLeft, ChevronRight, ArrowUpDown, Filter, X, MousePointerClick
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const regions = ['All', 'Western', 'Central', 'Southern', 'Northern', 'Eastern'];
const categories = ['All', 'Electronics', 'Machinery', 'Textiles', 'Chemicals'];

export default function Drilldown() {
  const { tenantId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useI18n();
  
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 0 });
  const [filters, setFilters] = useState({
    region: searchParams.get('region') || 'All',
    category: searchParams.get('category') || 'All',
    search: ''
  });
  const [sorting, setSorting] = useState([]);

  useEffect(() => {
    fetchData();
  }, [tenantId, pagination.page, filters.region, filters.category]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        page_size: pagination.pageSize
      });
      
      if (filters.region && filters.region !== 'All') params.append('region', filters.region);
      if (filters.category && filters.category !== 'All') params.append('category', filters.category);
      if (filters.search) params.append('search', filters.search);

      const response = await axios.get(`${API}/tenant/${tenantId}/sales/details?${params}`);
      setData(response.data.data || []);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total,
        totalPages: response.data.pagination.total_pages
      }));
    } catch (error) {
      toast.error('Failed to load sales data');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchData();
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
    
    // Update URL params
    const newParams = new URLSearchParams(searchParams);
    if (value && value !== 'All') {
      newParams.set(key, value);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setFilters({ region: 'All', category: 'All', search: '' });
    setSearchParams({});
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const exportCSV = () => {
    const headers = ['Date', 'Region', 'Category', 'Product', 'Customer', 'Quantity', 'Unit Price', 'Total'];
    const csvContent = [
      headers.join(','),
      ...data.map(row => [
        row.date,
        row.region,
        row.category,
        row.product_name,
        row.customer_name,
        row.quantity,
        row.unit_price,
        row.total_amount
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-drilldown-${tenantId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('CSV exported successfully');
  };

  // Table columns
  const columns = useMemo(() => [
    {
      accessorKey: 'date',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="text-neutral-400 hover:text-white p-0">
          Date <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="text-neutral-300">{row.getValue('date')}</span>
    },
    {
      accessorKey: 'region',
      header: 'Region',
      cell: ({ row }) => <Badge variant="outline" className="border-sky-500/50 text-sky-400">{row.getValue('region')}</Badge>
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => <Badge variant="outline" className="border-orange-500/50 text-orange-400">{row.getValue('category')}</Badge>
    },
    {
      accessorKey: 'product_name',
      header: 'Product',
      cell: ({ row }) => <span className="text-white font-medium">{row.getValue('product_name')}</span>
    },
    {
      accessorKey: 'customer_name',
      header: 'Customer',
      cell: ({ row }) => <span className="text-neutral-300">{row.getValue('customer_name')}</span>
    },
    {
      accessorKey: 'quantity',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="text-neutral-400 hover:text-white p-0">
          Qty <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="text-neutral-300">{row.getValue('quantity')?.toLocaleString()}</span>
    },
    {
      accessorKey: 'unit_price',
      header: 'Unit Price',
      cell: ({ row }) => <span className="text-neutral-300">LKR {row.getValue('unit_price')?.toLocaleString()}</span>
    },
    {
      accessorKey: 'total_amount',
      header: ({ column }) => (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')} className="text-neutral-400 hover:text-white p-0">
          Total <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="text-emerald-400 font-medium">LKR {row.getValue('total_amount')?.toLocaleString()}</span>
    },
  ], []);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    state: { sorting },
    onSortingChange: setSorting,
  });

  // Mini chart for filtered data
  const chartOption = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(23, 23, 23, 0.95)', borderColor: 'rgba(255, 255, 255, 0.1)', textStyle: { color: '#fff' } },
    grid: { top: 10, right: 10, bottom: 20, left: 40 },
    xAxis: {
      type: 'category',
      data: data.slice(0, 10).map((_, i) => `#${i + 1}`),
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', fontSize: 10 }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', fontSize: 10 },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    series: [{
      data: data.slice(0, 10).map(d => d.total_amount),
      type: 'bar',
      itemStyle: { color: '#0ea5e9', borderRadius: [2, 2, 0, 0] }
    }]
  };

  return (
    <div className="space-y-6" data-testid="drilldown-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('drilldownAnalytics')}
        </h1>
        <p className="text-neutral-400 mt-1">{t('drilldownSubtitle')}</p>
      </div>

      {/* Filters & Mini Chart */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Filters */}
        <Card className="bg-neutral-900/80 border-white/5 lg:col-span-2">
          <CardHeader className="pb-4">
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Filter className="w-5 h-5 text-sky-500" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                  <Input
                    placeholder={t('search')}
                    value={filters.search}
                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    className="pl-10 bg-black/50 border-white/10 text-white"
                    data-testid="drilldown-search"
                  />
                </div>
              </div>

              {/* Region Filter */}
              <Select value={filters.region} onValueChange={(v) => handleFilterChange('region', v)}>
                <SelectTrigger className="w-40 bg-black/50 border-white/10 text-white" data-testid="region-filter">
                  <SelectValue placeholder="Region" />
                </SelectTrigger>
                <SelectContent className="bg-neutral-900 border-white/10">
                  {regions.map(r => (
                    <SelectItem key={r} value={r} className="text-white hover:bg-white/10">{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Category Filter */}
              <Select value={filters.category} onValueChange={(v) => handleFilterChange('category', v)}>
                <SelectTrigger className="w-40 bg-black/50 border-white/10 text-white" data-testid="category-filter">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="bg-neutral-900 border-white/10">
                  {categories.map(c => (
                    <SelectItem key={c} value={c} className="text-white hover:bg-white/10">{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Actions */}
              <Button onClick={handleSearch} className="bg-sky-600 hover:bg-sky-500">
                <Search className="w-4 h-4 mr-2" />
                Search
              </Button>
              
              {(filters.region !== 'All' || filters.category !== 'All' || filters.search) && (
                <Button variant="ghost" onClick={clearFilters} className="text-neutral-400">
                  <X className="w-4 h-4 mr-2" />
                  Clear
                </Button>
              )}
            </div>

            {/* Active Filters */}
            {(filters.region !== 'All' || filters.category !== 'All') && (
              <div className="flex gap-2">
                {filters.region !== 'All' && (
                  <Badge className="bg-sky-500/20 text-sky-400">Region: {filters.region}</Badge>
                )}
                {filters.category !== 'All' && (
                  <Badge className="bg-orange-500/20 text-orange-400">Category: {filters.category}</Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mini Chart */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-sm text-neutral-400">Quick View</CardTitle>
          </CardHeader>
          <CardContent>
            <ReactECharts option={chartOption} style={{ height: 120 }} />
          </CardContent>
        </Card>
      </div>

      {/* Data Table */}
      <Card className="bg-neutral-900/80 border-white/5">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="font-heading text-lg">Sales Details</CardTitle>
            <CardDescription>{pagination.total.toLocaleString()} records found</CardDescription>
          </div>
          <Button variant="outline" className="border-white/20 text-white" onClick={exportCSV} data-testid="export-csv-btn">
            <Download className="w-4 h-4 mr-2" />
            {t('exportCSV')}
          </Button>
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
                    {table.getHeaderGroups().map(headerGroup => (
                      <TableRow key={headerGroup.id} className="border-white/10 bg-neutral-800">
                        {headerGroup.headers.map(header => (
                          <TableHead key={header.id} className="text-neutral-400 font-medium uppercase text-xs tracking-wider">
                            {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                          </TableHead>
                        ))}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.length ? (
                      table.getRowModel().rows.map(row => (
                        <TableRow key={row.id} className="border-white/5 hover:bg-white/5">
                          {row.getVisibleCells().map(cell => (
                            <TableCell key={cell.id}>
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={columns.length} className="h-24 text-center text-neutral-400">
                          No results found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <p className="text-neutral-400 text-sm">
                  Page {pagination.page} of {pagination.totalPages}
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
