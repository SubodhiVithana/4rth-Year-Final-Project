import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { 
  TrendingUp, Globe, Building2, Activity, Bell, ChevronRight, LogOut,
  BarChart3, PieChart, MapPin, Users, Server, Zap
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CommonDashboard() {
  const navigate = useNavigate();
  const { user, logout, tenants } = useAuth();
  const { t } = useI18n();
  
  const [loading, setLoading] = useState(true);
  const [trends, setTrends] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [categories, setCategories] = useState(null);
  const [regions, setRegions] = useState(null);
  const [health, setHealth] = useState(null);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [trendsRes, forecastRes, categoriesRes, regionsRes, healthRes, announcementsRes] = await Promise.all([
        axios.get(`${API}/common/industry-trends`),
        axios.get(`${API}/common/global-forecast`),
        axios.get(`${API}/common/top-categories`),
        axios.get(`${API}/common/top-regions`),
        axios.get(`${API}/common/platform-health`),
        axios.get(`${API}/common/announcements`)
      ]);
      
      setTrends(trendsRes.data);
      setForecast(forecastRes.data);
      setCategories(categoriesRes.data);
      setRegions(regionsRes.data);
      setHealth(healthRes.data);
      setAnnouncements(announcementsRes.data.announcements || []);
    } catch (error) {
      toast.error('Failed to load dashboard data');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Chart options
  const trendChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    grid: { top: 30, right: 20, bottom: 30, left: 50 },
    xAxis: {
      type: 'category',
      data: trends?.trends?.map(t => t.month) || [],
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa' }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', formatter: val => `${(val / 1000).toFixed(0)}K` },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    series: [{
      data: trends?.trends?.map(t => t.sales) || [],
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

  const forecastChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    grid: { top: 30, right: 20, bottom: 30, left: 50 },
    xAxis: {
      type: 'category',
      data: forecast?.forecast?.map(f => f.month) || [],
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa' }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', formatter: val => `${(val / 1000).toFixed(0)}K` },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    series: [{
      data: forecast?.forecast?.map(f => f.predicted) || [],
      type: 'bar',
      barWidth: '60%',
      itemStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: '#f97316' },
            { offset: 1, color: '#ea580c' }
          ]
        },
        borderRadius: [4, 4, 0, 0]
      }
    }]
  };

  const categoryChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 4, borderColor: '#0a0a0a', borderWidth: 2 },
      label: { show: false },
      emphasis: {
        label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#fff' }
      },
      labelLine: { show: false },
      data: categories?.categories?.map((c, i) => ({
        value: c.sales,
        name: c.name,
        itemStyle: { color: ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ef4444', '#eab308'][i] }
      })) || []
    }]
  };

  const regionChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    grid: { top: 10, right: 20, bottom: 30, left: 100 },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', formatter: val => `${(val / 1000).toFixed(0)}K` },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    yAxis: {
      type: 'category',
      data: regions?.regions?.map(r => r.name).reverse() || [],
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa' }
    },
    series: [{
      data: regions?.regions?.map(r => r.sales).reverse() || [],
      type: 'bar',
      barWidth: '60%',
      itemStyle: { color: '#22c55e', borderRadius: [0, 4, 4, 0] }
    }]
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4" />
          <p className="text-neutral-400">{t('loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950" data-testid="common-dashboard">
      {/* Top Navigation */}
      <nav className="h-16 bg-neutral-950/80 backdrop-blur-md border-b border-white/5 flex items-center px-6 justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sky-600 rounded-sm flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
          <span className="font-heading text-xl font-bold tracking-tight uppercase text-white">
            B2B Intellica
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <span className="text-neutral-400 text-sm">Welcome, {user?.name}</span>
          <Button
            variant="ghost"
            size="sm"
            className="text-neutral-400 hover:text-white"
            onClick={handleLogout}
            data-testid="logout-btn"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </nav>

      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-heading text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">
            {t('commonDashboard')}
          </h1>
          <p className="text-neutral-400 mt-2">{t('aggregatedInsights')}</p>
        </div>

        {/* CTA Button */}
        <div className="mb-8">
          <Button
            size="lg"
            className="bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider"
            onClick={() => navigate('/select-tenant')}
            data-testid="go-to-tenant-btn"
          >
            <Building2 className="mr-2 w-5 h-5" />
            {t('goToCompanyDashboard')}
            <ChevronRight className="ml-2 w-5 h-5" />
          </Button>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="trends" className="space-y-6">
          <TabsList className="bg-neutral-900 border border-white/10">
            <TabsTrigger value="trends" className="data-[state=active]:bg-sky-600">
              <BarChart3 className="w-4 h-4 mr-2" />
              Trends
            </TabsTrigger>
            <TabsTrigger value="forecast" className="data-[state=active]:bg-sky-600">
              <TrendingUp className="w-4 h-4 mr-2" />
              Forecast
            </TabsTrigger>
            <TabsTrigger value="benchmarks" className="data-[state=active]:bg-sky-600">
              <PieChart className="w-4 h-4 mr-2" />
              Benchmarks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trends" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Industry Sales Trend */}
              <Card className="bg-neutral-900/80 border-white/5">
                <CardHeader>
                  <CardTitle className="font-heading text-lg flex items-center gap-2">
                    <BarChart3 className="w-5 h-5 text-sky-500" />
                    {t('industrySalesTrend')}
                  </CardTitle>
                  <CardDescription>Aggregated monthly sales across all participants</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={trendChartOption} style={{ height: 300 }} />
                  <div className="mt-4 flex gap-4">
                    <div className="p-3 bg-neutral-800 rounded-sm flex-1">
                      <p className="text-neutral-400 text-xs uppercase">Total Sales</p>
                      <p className="text-2xl font-bold text-white">
                        LKR {(trends?.total_sales / 1000000).toFixed(1)}M
                      </p>
                    </div>
                    <div className="p-3 bg-neutral-800 rounded-sm flex-1">
                      <p className="text-neutral-400 text-xs uppercase">Avg Growth</p>
                      <p className="text-2xl font-bold text-emerald-500">
                        +{trends?.avg_growth}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Top Regions */}
              <Card className="bg-neutral-900/80 border-white/5">
                <CardHeader>
                  <CardTitle className="font-heading text-lg flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-emerald-500" />
                    {t('topRegions')}
                  </CardTitle>
                  <CardDescription>Regional sales contribution (aggregated)</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={regionChartOption} style={{ height: 300 }} />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="forecast" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Global Forecast */}
              <Card className="bg-neutral-900/80 border-white/5">
                <CardHeader>
                  <CardTitle className="font-heading text-lg flex items-center gap-2">
                    <Globe className="w-5 h-5 text-orange-500" />
                    {t('globalDemandForecast')}
                  </CardTitle>
                  <CardDescription>Predictions from federated global model</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={forecastChartOption} style={{ height: 300 }} />
                </CardContent>
              </Card>

              {/* Global Model Status */}
              <Card className="bg-neutral-900/80 border-white/5">
                <CardHeader>
                  <CardTitle className="font-heading text-lg flex items-center gap-2">
                    <Server className="w-5 h-5 text-purple-500" />
                    Global Model Status
                  </CardTitle>
                  <CardDescription>Federated learning model information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-xs uppercase mb-1">Version</p>
                      <p className="text-xl font-bold text-white font-mono">{forecast?.model?.version}</p>
                    </div>
                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-xs uppercase mb-1">Participants</p>
                      <p className="text-xl font-bold text-white">{forecast?.model?.participants}</p>
                    </div>
                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-xs uppercase mb-1">MAE</p>
                      <p className="text-xl font-bold text-emerald-500">{forecast?.model?.mae}</p>
                    </div>
                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-xs uppercase mb-1">MAPE</p>
                      <p className="text-xl font-bold text-emerald-500">{forecast?.model?.mape}%</p>
                    </div>
                  </div>
                  <div className="p-4 bg-sky-950/30 border border-sky-500/30 rounded-sm">
                    <p className="text-sky-300 text-sm">
                      <Zap className="w-4 h-4 inline mr-2" />
                      Last round: {new Date(forecast?.model?.last_round).toLocaleDateString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="benchmarks" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              {/* Top Categories */}
              <Card className="bg-neutral-900/80 border-white/5">
                <CardHeader>
                  <CardTitle className="font-heading text-lg flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-purple-500" />
                    {t('topCategories')}
                  </CardTitle>
                  <CardDescription>Category performance (aggregated)</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={categoryChartOption} style={{ height: 300 }} />
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {categories?.categories?.slice(0, 6).map((cat, i) => (
                      <div key={cat.name} className="flex items-center gap-2 text-sm">
                        <div className={`w-3 h-3 rounded-sm`} style={{ backgroundColor: ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ef4444', '#eab308'][i] }} />
                        <span className="text-neutral-400 truncate">{cat.name}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Platform Health */}
              <Card className="bg-neutral-900/80 border-white/5">
                <CardHeader>
                  <CardTitle className="font-heading text-lg flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-500" />
                    {t('platformHealth')}
                  </CardTitle>
                  <CardDescription>System status and metrics</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-xs uppercase mb-1">Active Tenants</p>
                      <p className="text-2xl font-bold text-white flex items-center">
                        <Users className="w-5 h-5 mr-2 text-sky-500" />
                        {health?.active_tenants}
                      </p>
                    </div>
                    <div className="p-4 bg-neutral-800 rounded-sm">
                      <p className="text-neutral-400 text-xs uppercase mb-1">Uptime</p>
                      <p className="text-2xl font-bold text-emerald-500">{health?.uptime}</p>
                    </div>
                  </div>
                  <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-sm flex items-center justify-between">
                    <span className="text-emerald-300">System Status</span>
                    <Badge className="bg-emerald-500 text-white uppercase">{health?.system_status}</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Announcements */}
        <Card className="mt-6 bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Bell className="w-5 h-5 text-orange-500" />
              {t('announcements')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {announcements.map((ann, index) => (
                <AccordionItem key={ann.id || index} value={`item-${index}`} className="border-white/10">
                  <AccordionTrigger className="text-white hover:no-underline">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className={`
                        ${ann.type === 'feature' ? 'border-sky-500 text-sky-400' : ''}
                        ${ann.type === 'model' ? 'border-purple-500 text-purple-400' : ''}
                        ${ann.type === 'maintenance' ? 'border-orange-500 text-orange-400' : ''}
                      `}>
                        {ann.type}
                      </Badge>
                      {ann.title}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-neutral-400">
                    {ann.content}
                    <p className="text-xs text-neutral-500 mt-2">
                      {new Date(ann.created_at).toLocaleDateString()}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
