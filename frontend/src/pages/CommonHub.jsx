import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import { 
  Globe, TrendingUp, BarChart3, MapPin, Package, Users, Activity, 
  ArrowLeft, Bell, CheckCircle, AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../lib/auth';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CommonHub() {
  const navigate = useNavigate();
  const { tenant } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [industryTrends, setIndustryTrends] = useState(null);
  const [globalForecast, setGlobalForecast] = useState(null);
  const [topCategories, setTopCategories] = useState(null);
  const [topRegions, setTopRegions] = useState(null);
  const [platformHealth, setPlatformHealth] = useState(null);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [trends, forecast, categories, regions, health, announce] = await Promise.all([
        axios.get(`${API}/common/industry-trends`),
        axios.get(`${API}/common/global-forecast`),
        axios.get(`${API}/common/top-categories`),
        axios.get(`${API}/common/top-regions`),
        axios.get(`${API}/common/platform-health`),
        axios.get(`${API}/common/announcements`)
      ]);
      
      setIndustryTrends(trends.data);
      setGlobalForecast(forecast.data);
      setTopCategories(categories.data);
      setTopRegions(regions.data);
      setPlatformHealth(health.data);
      setAnnouncements(announce.data.announcements || []);
    } catch (error) {
      toast.error('Failed to load common hub data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950" data-testid="common-hub">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/network-hub')}
              className="text-slate-400 hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <Globe className="w-8 h-8 text-cyan-500" />
              <div>
                <h1 className="text-xl font-bold text-white">Common Hub</h1>
                <p className="text-slate-400 text-sm">Industry-Level Insights</p>
              </div>
            </div>
          </div>
          
          <Button 
            onClick={() => tenant && navigate(`/tenant/${tenant.id}/overview`)}
            className="bg-cyan-600 hover:bg-cyan-500"
          >
            Go to My Dashboard
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Announcements */}
        {announcements.length > 0 && (
          <div className="space-y-2">
            {announcements.slice(0, 2).map((ann, i) => (
              <Alert 
                key={i} 
                className={ann.type === 'feature' ? 'bg-cyan-950/30 border-cyan-500/30' : 'bg-emerald-950/30 border-emerald-500/30'}
              >
                <Bell className={`h-4 w-4 ${ann.type === 'feature' ? 'text-cyan-500' : 'text-emerald-500'}`} />
                <AlertDescription className={ann.type === 'feature' ? 'text-cyan-300' : 'text-emerald-300'}>
                  <strong>{ann.title}:</strong> {ann.content}
                </AlertDescription>
              </Alert>
            ))}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-6 text-center">
              <TrendingUp className="w-8 h-8 text-cyan-500 mx-auto mb-2" />
              <p className="text-3xl font-bold text-white">
                {industryTrends?.total_sales ? (industryTrends.total_sales / 1000000).toFixed(1) + 'M' : 'N/A'}
              </p>
              <p className="text-slate-400 text-sm">Total Industry Sales</p>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-6 text-center">
              <BarChart3 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-3xl font-bold text-emerald-500">
                +{industryTrends?.avg_growth || 0}%
              </p>
              <p className="text-slate-400 text-sm">Avg Growth</p>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-6 text-center">
              <Users className="w-8 h-8 text-purple-500 mx-auto mb-2" />
              <p className="text-3xl font-bold text-white">
                {platformHealth?.active_tenants || 0}
              </p>
              <p className="text-slate-400 text-sm">Active Participants</p>
            </CardContent>
          </Card>
          
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-6 text-center">
              <Activity className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="text-3xl font-bold text-white">
                {globalForecast?.model?.mape ? (100 - globalForecast.model.mape).toFixed(1) : 'N/A'}%
              </p>
              <p className="text-slate-400 text-sm">Global Model Accuracy</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Industry Trends Chart */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Industry Sales Trend</CardTitle>
              <CardDescription>Aggregated monthly sales across all participants</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-end gap-2">
                {industryTrends?.trends?.slice(-12).map((item, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center">
                    <div 
                      className="w-full bg-cyan-600 rounded-t"
                      style={{ 
                        height: `${Math.max(20, (item.sales / Math.max(...industryTrends.trends.map(t => t.sales))) * 200)}px` 
                      }}
                    />
                    <p className="text-xs text-slate-500 mt-2">{item.month.substring(0, 3)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Global Forecast */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Global Demand Forecast</CardTitle>
              <CardDescription>Federated model predictions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-end gap-2">
                {globalForecast?.forecast?.slice(0, 12).map((item, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center">
                    <div 
                      className="w-full bg-emerald-600 rounded-t"
                      style={{ 
                        height: `${Math.max(20, (item.predicted / Math.max(...globalForecast.forecast.map(f => f.predicted))) * 200)}px` 
                      }}
                    />
                    <p className="text-xs text-slate-500 mt-2">{item.month.slice(-2)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Top Regions */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-cyan-500" />
                Top Regions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topRegions?.regions?.slice(0, 6).map((region, i) => (
                  <div key={i}>
                    <div className="flex justify-between mb-1">
                      <span className="text-white text-sm">{region.name}</span>
                      <span className="text-slate-400 text-sm">{region.contribution}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-cyan-600 rounded-full"
                        style={{ width: `${(region.contribution / topRegions.regions[0].contribution) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Categories */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-500" />
                Top Categories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topCategories?.categories?.slice(0, 6).map((cat, i) => (
                  <div key={i}>
                    <div className="flex justify-between mb-1">
                      <span className="text-white text-sm">{cat.name}</span>
                      <span className={`text-sm ${cat.growth >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {cat.growth >= 0 ? '+' : ''}{cat.growth}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${(cat.sales / topCategories.categories[0].sales) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Platform Health */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Platform Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-800 rounded-lg text-center">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                <p className="text-white font-medium capitalize">{platformHealth?.system_status}</p>
                <p className="text-slate-500 text-sm">System Status</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg text-center">
                <p className="text-2xl font-bold text-white">{platformHealth?.uptime}</p>
                <p className="text-slate-500 text-sm">Uptime</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg text-center">
                <p className="text-2xl font-bold text-cyan-500">{platformHealth?.model_version}</p>
                <p className="text-slate-500 text-sm">Model Version</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg text-center">
                <p className="text-white text-sm">
                  {platformHealth?.last_round 
                    ? new Date(platformHealth.last_round).toLocaleDateString()
                    : 'N/A'}
                </p>
                <p className="text-slate-500 text-sm">Last Federated Round</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
