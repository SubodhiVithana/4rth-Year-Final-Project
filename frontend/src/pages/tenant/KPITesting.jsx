import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { 
  TestTube, Loader2, CheckCircle, XCircle, AlertCircle, Download, 
  TrendingUp, TrendingDown, Package, DollarSign, Percent, BarChart3,
  ArrowUpRight, ArrowDownRight, RefreshCw, Database
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function KPITesting() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  const isMounted = useRef(true);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [kpiData, setKpiData] = useState(null);
  const [filters, setFilters] = useState(null);
  const [groupAField, setGroupAField] = useState('Region');
  const [groupAValue, setGroupAValue] = useState('');
  const [groupBField, setGroupBField] = useState('Region');
  const [groupBValue, setGroupBValue] = useState('');
  const [metric, setMetric] = useState('Net_Sales_Qty');
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState(null);

  useEffect(() => {
    isMounted.current = true;
    fetchData();
    
    return () => {
      isMounted.current = false;
    };
  }, [tenantId]);

  const fetchData = async () => {
    if (!tenantId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Fetch data sequentially to avoid race conditions
      const overviewRes = await axios.get(`${API}/tenant/${tenantId}/overview`);
      if (!isMounted.current) return;
      setKpiData(overviewRes.data);
      
      const filtersRes = await axios.get(`${API}/tenant/${tenantId}/filters`);
      if (!isMounted.current) return;
      setFilters(filtersRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
      if (isMounted.current) {
        setError('Failed to load data. Please try again.');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const handleTest = async () => {
    if (!groupAValue || !groupBValue) {
      toast.error('Please select both groups');
      return;
    }
    if (groupAValue === groupBValue && groupAField === groupBField) {
      toast.error('Groups must be different');
      return;
    }

    setTesting(true);
    try {
      const params = new URLSearchParams({
        group_a_field: groupAField,
        group_a_value: groupAValue,
        group_b_field: groupBField,
        group_b_value: groupBValue,
        metric
      });
      const response = await axios.post(`${API}/tenant/${tenantId}/ab-test?${params}`);
      setResults(response.data);
      toast.success('Test completed!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Test failed');
    } finally {
      setTesting(false);
    }
  };

  const getFieldOptions = (field) => {
    if (!filters) return [];
    switch (field) {
      case 'Region': return filters.regions || [];
      case 'Brand': return filters.brands || [];
      case 'Zone': return filters.zones || [];
      case 'Itemcode': return filters.itemcodes || [];
      case 'ItemName': return filters.itemnames || [];
      case 'Dealcode': return filters.dealcodes || [];
      case 'Debname': return filters.debnames || [];
      default: return [];
    }
  };

  const downloadResults = async () => {
    if (!kpiData) return;
    
    try {
      // Generate PDF report using jsPDF
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(20);
      doc.setTextColor(14, 165, 233); // cyan
      doc.text('KPI Dashboard & A/B Testing Report', 20, 20);
      
      // Company info
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 30);
      
      // KPIs
      doc.setFontSize(14);
      doc.setTextColor(0);
      doc.text('Key Performance Indicators', 20, 45);
      
      doc.setFontSize(11);
      const kpis = kpiData.kpis || {};
      let y = 55;
      doc.text(`Total Sales Qty: ${(kpis.total_sales || 0).toLocaleString()}`, 25, y); y += 8;
      doc.text(`Net Sales Qty: ${(kpis.net_sales || 0).toLocaleString()}`, 25, y); y += 8;
      doc.text(`Return Rate: ${(kpis.return_rate || 0).toFixed(2)}%`, 25, y); y += 8;
      doc.text(`Total Records: ${(kpis.records_count || 0).toLocaleString()}`, 25, y); y += 8;
      doc.text(`Top Region: ${kpiData.top_performers?.top_region || 'N/A'}`, 25, y); y += 8;
      doc.text(`Top Brand: ${kpiData.top_performers?.top_brand || 'N/A'}`, 25, y); y += 15;
      
      // Regional Sales Table
      doc.setFontSize(14);
      doc.text('Regional Performance', 20, y); y += 10;
      
      doc.setFontSize(10);
      const regions = kpiData.regional_breakdown || [];
      regions.slice(0, 10).forEach((r, i) => {
        doc.text(`${i + 1}. ${r.region}: ${(r.sales || 0).toLocaleString()}`, 25, y);
        y += 7;
      });
      
      // A/B Test Results if available
      if (results) {
        y += 10;
        doc.setFontSize(14);
        doc.text('A/B Test Results', 20, y); y += 10;
        
        doc.setFontSize(11);
        doc.text(`Test Metric: ${metric.replace('_', ' ')}`, 25, y); y += 8;
        doc.text(`Group A: ${groupAField} = ${groupAValue}`, 25, y); y += 8;
        doc.text(`Group B: ${groupBField} = ${groupBValue}`, 25, y); y += 8;
        
        // Handle nested test_results structure from API
        const testResults = results.test_results || results;
        if (testResults.significant !== undefined) {
          doc.text(`Statistically Significant: ${testResults.significant ? 'Yes' : 'No'}`, 25, y); y += 8;
        }
        if (testResults.p_value !== undefined) {
          doc.text(`P-Value: ${testResults.p_value.toFixed(4)}`, 25, y); y += 8;
        }
        if (testResults.effect_size) {
          doc.text(`Effect Size: ${testResults.effect_size}`, 25, y); y += 8;
        }
        
        // Add group statistics
        if (results.group_a) {
          doc.text(`Group A Mean: ${results.group_a.mean?.toFixed(2) || 'N/A'} (n=${results.group_a.count || 0})`, 25, y); y += 8;
        }
        if (results.group_b) {
          doc.text(`Group B Mean: ${results.group_b.mean?.toFixed(2) || 'N/A'} (n=${results.group_b.count || 0})`, 25, y); y += 8;
        }
        
        // Add interpretation
        if (results.interpretation) {
          y += 5;
          doc.setFontSize(10);
          const interpretLines = doc.splitTextToSize(results.interpretation, 170);
          interpretLines.forEach((line) => {
            doc.text(line, 25, y);
            y += 6;
          });
        }
      }
      
      doc.save('kpi_report.pdf');
      toast.success('Downloaded PDF report');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const kpis = kpiData?.kpis || {};
  const hasData = kpis.records_count > 0;

  // KPI Trend Chart Options
  const getTrendChartOptions = () => {
    const monthlySales = kpiData?.monthly_trend || [];
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: monthlySales.map(m => `${m.year}/${m.month}`),
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' }
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: '#334155' } }
      },
      series: [
        {
          name: 'Net Sales',
          type: 'line',
          data: monthlySales.map(m => m.sales),
          smooth: true,
          areaStyle: { color: 'rgba(6, 182, 212, 0.2)' },
          itemStyle: { color: '#06b6d4' },
          lineStyle: { width: 3 }
        }
      ]
    };
  };

  // Regional Breakdown Chart
  const getRegionalChartOptions = () => {
    const regionalSales = kpiData?.regional_sales || [];
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: regionalSales.map(r => r.region),
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8', rotate: 45 }
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: '#334155' } }
      },
      series: [
        {
          name: 'Sales',
          type: 'bar',
          data: regionalSales.map(r => r.sales),
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#06b6d4' },
                { offset: 1, color: '#0891b2' }
              ]
            }
          }
        }
      ]
    };
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
        <p className="text-slate-400">Loading KPI data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <p className="text-red-400">{error}</p>
        <Button onClick={fetchData} variant="outline" className="border-slate-700 text-white">
          <RefreshCw className="w-4 h-4 mr-2" />Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="kpi-testing-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">{t('kpiAbTestingTitle')}</h1>
          <p className="text-slate-400 mt-1">{t('statisticalAnalysis')}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-slate-700 text-white" onClick={fetchData}>
            <RefreshCw className="w-4 h-4 mr-2" />{t('loading') === 'Loading...' ? 'Refresh' : t('loading').replace('...', '')}
          </Button>
          {results && (
            <Button variant="outline" className="border-slate-700 text-white" onClick={downloadResults}>
              <Download className="w-4 h-4 mr-2" />{t('download')}
            </Button>
          )}
        </div>
      </div>

      {!hasData ? (
        <Card className="bg-amber-950/30 border-amber-500/30">
          <CardContent className="p-12 text-center">
            <Database className="w-16 h-16 text-amber-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">{t('noData')}</h3>
            <p className="text-slate-400 mb-4">{t('uploadData')}</p>
            <Button onClick={() => window.location.href = `/tenant/${tenantId}/upload`} className="bg-amber-600 hover:bg-amber-500">
              {t('uploadData')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ==================== KPI SECTION ==================== */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-cyan-400" />
              Key Performance Indicators
            </h2>

            {/* Primary KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="bg-gradient-to-br from-cyan-900/50 to-slate-900 border-cyan-500/30">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Package className="w-8 h-8 text-cyan-400" />
                    <span className="text-emerald-400 text-sm flex items-center">
                      <ArrowUpRight className="w-4 h-4" />+12%
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm">Total Sales Qty</p>
                  <p className="text-3xl font-bold text-white">{kpis.total_sales?.toLocaleString() || 0}</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <DollarSign className="w-8 h-8 text-emerald-400" />
                    <span className="text-emerald-400 text-sm flex items-center">
                      <ArrowUpRight className="w-4 h-4" />+8%
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm">Net Sales Qty</p>
                  <p className="text-3xl font-bold text-white">{kpis.net_sales?.toLocaleString() || 0}</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-amber-900/50 to-slate-900 border-amber-500/30">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <Percent className="w-8 h-8 text-amber-400" />
                    <span className="text-red-400 text-sm flex items-center">
                      <ArrowDownRight className="w-4 h-4" />-2%
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm">Return Rate</p>
                  <p className="text-3xl font-bold text-white">
                    {kpis.total_returns && kpis.total_sales 
                      ? ((kpis.total_returns / kpis.total_sales) * 100).toFixed(1)
                      : 0}%
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-900/50 to-slate-900 border-purple-500/30">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <TrendingUp className="w-8 h-8 text-purple-400" />
                    <span className="text-emerald-400 text-sm flex items-center">
                      <ArrowUpRight className="w-4 h-4" />+5%
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm">Total Records</p>
                  <p className="text-3xl font-bold text-white">{kpis.records_count?.toLocaleString() || 0}</p>
                </CardContent>
              </Card>
            </div>

            {/* Secondary KPIs */}
            <div className="grid lg:grid-cols-3 gap-4">
              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Top Region</p>
                      <p className="text-xl font-bold text-white">
                        {kpiData?.regional_sales?.[0]?.region || 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 text-sm">Sales</p>
                      <p className="text-lg font-bold text-cyan-400">
                        {kpiData?.regional_sales?.[0]?.sales?.toLocaleString() || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Top Brand</p>
                      <p className="text-xl font-bold text-white">
                        {kpiData?.brand_sales?.[0]?.brand || 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 text-sm">Sales</p>
                      <p className="text-lg font-bold text-emerald-400">
                        {kpiData?.brand_sales?.[0]?.sales?.toLocaleString() || 0}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-slate-400 text-sm">Total Returns</p>
                      <p className="text-xl font-bold text-white">
                        {kpis.total_returns?.toLocaleString() || 0}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 text-sm">Units Returned</p>
                      <p className="text-lg font-bold text-red-400">
                        -{((kpis.total_returns / kpis.total_sales) * 100 || 0).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* KPI Charts */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Sales Trend</CardTitle>
                  <CardDescription>Monthly net sales over time</CardDescription>
                </CardHeader>
                <CardContent>
                  {kpiData?.monthly_trend?.length > 0 ? (
                    <ReactECharts option={getTrendChartOptions()} style={{ height: '300px' }} theme="dark" />
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-slate-500">
                      No trend data available
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Sales by Region</CardTitle>
                  <CardDescription>Regional performance breakdown</CardDescription>
                </CardHeader>
                <CardContent>
                  {kpiData?.regional_sales?.length > 0 ? (
                    <ReactECharts option={getRegionalChartOptions()} style={{ height: '300px' }} theme="dark" />
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-slate-500">
                      No regional data available
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* ==================== A/B TESTING SECTION ==================== */}
          <div className="space-y-6 pt-6 border-t border-slate-800">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <TestTube className="w-5 h-5 text-purple-400" />
              A/B Testing
              <span className="text-sm font-normal text-slate-400 ml-2">Statistical comparison using T-Test & Cohen's d</span>
            </h2>

            {/* Test Configuration */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Group A */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-cyan-400 text-lg">{t('groupA')}</CardTitle>
                  <CardDescription>{t('compareGroupsStatistically')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Select value={groupAField} onValueChange={(v) => { setGroupAField(v); setGroupAValue(''); }}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue placeholder={t('selectField')} />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="Region" className="text-white">Region</SelectItem>
                      <SelectItem value="Brand" className="text-white">Brand</SelectItem>
                      <SelectItem value="Zone" className="text-white">Zone</SelectItem>
                      <SelectItem value="Itemcode" className="text-white">Item Code</SelectItem>
                      <SelectItem value="ItemName" className="text-white">Product Name</SelectItem>
                      <SelectItem value="Dealcode" className="text-white">Dealer Code</SelectItem>
                      <SelectItem value="Debname" className="text-white">Dealer Name</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={groupAValue} onValueChange={setGroupAValue}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue placeholder={t('selectValue')} />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 max-h-60">
                      {getFieldOptions(groupAField).map(opt => (
                        <SelectItem key={opt} value={opt} className="text-white">{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              {/* Group B */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-emerald-400 text-lg">{t('groupB')}</CardTitle>
                  <CardDescription>{t('compareGroupsStatistically')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Select value={groupBField} onValueChange={(v) => { setGroupBField(v); setGroupBValue(''); }}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue placeholder={t('selectField')} />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="Region" className="text-white">Region</SelectItem>
                      <SelectItem value="Brand" className="text-white">Brand</SelectItem>
                      <SelectItem value="Zone" className="text-white">Zone</SelectItem>
                      <SelectItem value="Itemcode" className="text-white">Item Code</SelectItem>
                      <SelectItem value="ItemName" className="text-white">Product Name</SelectItem>
                      <SelectItem value="Dealcode" className="text-white">Dealer Code</SelectItem>
                      <SelectItem value="Debname" className="text-white">Dealer Name</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={groupBValue} onValueChange={setGroupBValue}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue placeholder={t('selectValue')} />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700 max-h-60">
                      {getFieldOptions(groupBField).map(opt => (
                        <SelectItem key={opt} value={opt} className="text-white">{opt}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              {/* Metric */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-lg">{t('metric')}</CardTitle>
                  <CardDescription>{t('selectOption')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Select value={metric} onValueChange={setMetric}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="Net_Sales_Qty" className="text-white">{t('netSalesQty')}</SelectItem>
                      <SelectItem value="Sales_Qty" className="text-white">Sales Quantity</SelectItem>
                      <SelectItem value="Returns_Q" className="text-white">Returns Quantity</SelectItem>
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>
            </div>

            <Button
              onClick={handleTest}
              disabled={testing || !groupAValue || !groupBValue}
              className="w-full bg-purple-600 hover:bg-purple-500 font-semibold py-5"
              data-testid="run-test-btn"
            >
              {testing ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('analyzing')}</>
              ) : (
                <><TestTube className="mr-2 h-4 w-4" />{t('runAbTest')}</>
              )}
            </Button>

            {/* Results */}
            {results && (
              <div className="space-y-6">
                {/* Group Stats */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="bg-gradient-to-br from-cyan-900/50 to-slate-900 border-cyan-500/30">
                    <CardHeader>
                      <CardTitle className="text-cyan-400">{t('groupA')}: {results.group_a.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-slate-400 text-sm">Count</p>
                          <p className="text-2xl font-bold text-white">{results.group_a.count}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">Mean</p>
                          <p className="text-2xl font-bold text-white">{results.group_a.mean.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">Std Dev</p>
                          <p className="text-2xl font-bold text-white">{results.group_a.std.toLocaleString()}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30">
                    <CardHeader>
                      <CardTitle className="text-emerald-400">Group B: {results.group_b.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-slate-400 text-sm">Count</p>
                          <p className="text-2xl font-bold text-white">{results.group_b.count}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">Mean</p>
                          <p className="text-2xl font-bold text-white">{results.group_b.mean.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-sm">Std Dev</p>
                          <p className="text-2xl font-bold text-white">{results.group_b.std.toLocaleString()}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Test Results */}
                <Card className="bg-slate-900 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white">Statistical Test Results</CardTitle>
                    <CardDescription>T-Test & Cohen's d Effect Size</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-4 gap-6">
                      <div className="p-6 bg-slate-800 rounded-xl text-center">
                        <p className="text-slate-400 mb-2">T-Statistic</p>
                        <p className="text-3xl font-bold text-white font-mono">
                          {results.test_results.t_statistic.toFixed(3)}
                        </p>
                      </div>
                      <div className="p-6 bg-slate-800 rounded-xl text-center">
                        <p className="text-slate-400 mb-2">P-Value</p>
                        <p className={`text-3xl font-bold font-mono ${results.test_results.p_value < 0.05 ? 'text-emerald-500' : 'text-amber-500'}`}>
                          {results.test_results.p_value.toFixed(6)}
                        </p>
                      </div>
                      <div className="p-6 bg-slate-800 rounded-xl text-center">
                        <p className="text-slate-400 mb-2">Cohen's d</p>
                        <p className="text-3xl font-bold text-white font-mono">
                          {results.test_results.cohens_d.toFixed(3)}
                        </p>
                      </div>
                      <div className="p-6 bg-slate-800 rounded-xl text-center">
                        <p className="text-slate-400 mb-2">Effect Size</p>
                        <p className={`text-3xl font-bold capitalize ${
                          results.test_results.effect_size === 'large' ? 'text-red-500' :
                          results.test_results.effect_size === 'medium' ? 'text-amber-500' : 'text-emerald-500'
                        }`}>
                          {results.test_results.effect_size}
                        </p>
                      </div>
                    </div>

                    {/* Interpretation */}
                    <Alert className={`mt-6 ${results.test_results.significant ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-amber-950/30 border-amber-500/30'}`}>
                      {results.test_results.significant ? (
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                      )}
                      <AlertDescription className={results.test_results.significant ? 'text-emerald-300' : 'text-amber-300'}>
                        {results.interpretation}
                      </AlertDescription>
                    </Alert>

                    {/* Explanation */}
                    <div className="mt-6 p-4 bg-slate-800 rounded-lg">
                      <h4 className="text-white font-medium mb-3">Understanding the Results</h4>
                      <div className="space-y-2 text-sm text-slate-400">
                        <p><strong className="text-white">T-Test:</strong> Determines if the difference between group means is statistically significant (p &lt; 0.05).</p>
                        <p><strong className="text-white">Cohen's d:</strong> Measures the magnitude of the effect - how "big" the difference is.</p>
                        <p><strong className="text-white">Effect Size:</strong> Small (&lt;0.2), Medium (0.2-0.8), Large (&gt;0.8) - indicates practical significance.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
