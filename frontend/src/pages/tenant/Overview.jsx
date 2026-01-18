import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { 
  TrendingUp, TrendingDown, DollarSign, MapPin, Package, Target, Info
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Overview() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    fetchOverviewData();
  }, [tenantId]);

  const fetchOverviewData = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/overview`);
      setData(response.data);
    } catch (error) {
      toast.error('Failed to load overview data');
    } finally {
      setLoading(false);
    }
  };

  const handleChartClick = (params, chartType) => {
    const filters = {};
    if (chartType === 'region' && params.name) {
      filters.region = params.name;
    } else if (chartType === 'category' && params.name) {
      filters.category = params.name;
    } else if (chartType === 'monthly' && params.name) {
      // Extract month for filtering
      filters.month = params.name;
    }
    
    const queryString = new URLSearchParams(filters).toString();
    navigate(`/tenant/${tenantId}/drilldown${queryString ? `?${queryString}` : ''}`);
  };

  // KPI Cards
  const kpis = data?.kpis ? [
    { 
      label: t('totalSales'), 
      value: `LKR ${(data.kpis.total_sales / 1000000).toFixed(1)}M`,
      icon: DollarSign,
      color: 'text-sky-500',
      bgColor: 'bg-sky-500/10'
    },
    { 
      label: t('growth'), 
      value: `${data.kpis.growth > 0 ? '+' : ''}${data.kpis.growth}%`,
      icon: data.kpis.growth > 0 ? TrendingUp : TrendingDown,
      color: data.kpis.growth > 0 ? 'text-emerald-500' : 'text-red-500',
      bgColor: data.kpis.growth > 0 ? 'bg-emerald-500/10' : 'bg-red-500/10'
    },
    { 
      label: t('topRegion'), 
      value: data.kpis.top_region,
      icon: MapPin,
      color: 'text-orange-500',
      bgColor: 'bg-orange-500/10'
    },
    { 
      label: t('topProduct'), 
      value: data.kpis.top_product,
      icon: Package,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10'
    },
    { 
      label: t('forecastAccuracy'), 
      value: `${data.kpis.forecast_accuracy}%`,
      icon: Target,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10'
    },
  ] : [];

  // Chart Options
  const monthlySalesOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    grid: { top: 30, right: 20, bottom: 30, left: 60 },
    xAxis: {
      type: 'category',
      data: data?.monthly_sales?.map(m => m.month) || [],
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa' },
      triggerEvent: true
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', formatter: val => `${(val / 1000).toFixed(0)}K` },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    series: [{
      data: data?.monthly_sales?.map(m => m.sales) || [],
      type: 'line',
      smooth: true,
      lineStyle: { color: '#0ea5e9', width: 3 },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(14, 165, 233, 0.3)' },
            { offset: 1, color: 'rgba(14, 165, 233, 0)' }
          ]
        }
      },
      itemStyle: { color: '#0ea5e9' }
    }]
  };

  const regionalSalesOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    series: [{
      type: 'pie',
      radius: ['45%', '75%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#0a0a0a', borderWidth: 3 },
      label: {
        show: true,
        position: 'outside',
        color: '#a1a1aa',
        formatter: '{b}: {d}%'
      },
      labelLine: { lineStyle: { color: '#404040' } },
      data: data?.regional_sales?.map((r, i) => ({
        value: r.sales,
        name: r.region,
        itemStyle: { color: ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ef4444'][i % 5] }
      })) || []
    }]
  };

  const categorySalesOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' },
      axisPointer: { type: 'shadow' }
    },
    grid: { top: 20, right: 20, bottom: 40, left: 100 },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', formatter: val => `${(val / 1000).toFixed(0)}K` },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    yAxis: {
      type: 'category',
      data: data?.category_sales?.map(c => c.category) || [],
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa' },
      triggerEvent: true
    },
    series: [{
      data: data?.category_sales?.map((c, i) => ({
        value: c.sales,
        itemStyle: { color: ['#0ea5e9', '#f97316', '#22c55e', '#a855f7'][i % 4] }
      })) || [],
      type: 'bar',
      barWidth: '60%',
      itemStyle: { borderRadius: [0, 4, 4, 0] }
    }]
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="overview-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('overview')}
        </h1>
        <div className="flex items-center gap-2 mt-2">
          <Info className="w-4 h-4 text-sky-500" />
          <p className="text-neutral-400 text-sm">{t('clickToDrilldown')}</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {kpis.map((kpi, index) => (
          <Card key={index} className="kpi-card" data-testid={`kpi-${index}`}>
            <CardContent className="p-4">
              <div className={`w-10 h-10 rounded-sm ${kpi.bgColor} flex items-center justify-center mb-3`}>
                <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <p className="text-neutral-400 text-xs uppercase tracking-wider">{kpi.label}</p>
              <p className={`text-xl font-bold ${kpi.color} mt-1`}>{kpi.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Sales */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg">Monthly Sales Trend</CardTitle>
            <CardDescription>Click any point to drill down</CardDescription>
          </CardHeader>
          <CardContent>
            <ReactECharts 
              option={monthlySalesOption} 
              style={{ height: 300 }} 
              onEvents={{ click: (p) => handleChartClick(p, 'monthly') }}
            />
          </CardContent>
        </Card>

        {/* Regional Sales */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg">Sales by Region</CardTitle>
            <CardDescription>Click a segment to drill down</CardDescription>
          </CardHeader>
          <CardContent>
            <ReactECharts 
              option={regionalSalesOption} 
              style={{ height: 300 }} 
              onEvents={{ click: (p) => handleChartClick(p, 'region') }}
            />
          </CardContent>
        </Card>

        {/* Category Sales */}
        <Card className="bg-neutral-900/80 border-white/5 lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-lg">Sales by Category</CardTitle>
            <CardDescription>Click a bar to drill down to detailed transactions</CardDescription>
          </CardHeader>
          <CardContent>
            <ReactECharts 
              option={categorySalesOption} 
              style={{ height: 280 }} 
              onEvents={{ click: (p) => handleChartClick(p, 'category') }}
            />
          </CardContent>
        </Card>
      </div>

      {/* Data Quality Badge */}
      <div className="flex items-center justify-end">
        <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
          Data Quality Score: {data?.kpis?.data_quality_score || 85}%
        </Badge>
      </div>
    </div>
  );
}
