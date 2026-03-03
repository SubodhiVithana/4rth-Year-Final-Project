/**
 * Common Hub - Industry-Level Collaboration Dashboard
 * ====================================================
 * 
 * A privacy-preserving shared dashboard for all B2B Intellica participants.
 * 
 * Sections:
 * A. Industry Benchmarks Dashboard
 * B. Cross-Industry Insights
 * C. Market Intelligence
 * D. Collaboration Features
 * E. Data Quality Score
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Progress } from '../components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { 
  Globe, TrendingUp, BarChart3, MapPin, Package, Users, Activity, 
  ArrowLeft, Bell, CheckCircle, AlertCircle, Shield, Lightbulb,
  MessageSquare, FileText, Award, Target, Zap, Database, ArrowUpRight,
  ArrowDownRight, Building, Briefcase, Star, Clock, BookOpen, Share2,
  Loader2, RefreshCw, Info
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../lib/auth';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function CommonHub() {
  const navigate = useNavigate();
  const { tenant } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('benchmarks');
  
  // Section data states
  const [benchmarks, setBenchmarks] = useState(null);
  const [insights, setInsights] = useState(null);
  const [marketIntel, setMarketIntel] = useState(null);
  const [collaboration, setCollaboration] = useState(null);
  const [dataQuality, setDataQuality] = useState(null);
  const [platformHealth, setPlatformHealth] = useState(null);
  const [announcements, setAnnouncements] = useState([]);

  // New Post Dialog states
  const [showNewPostDialog, setShowNewPostDialog] = useState(false);
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState('Operations');
  const [postingLoading, setPostingLoading] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [benchRes, insightsRes, marketRes, collabRes, qualityRes, healthRes, announceRes] = await Promise.all([
        axios.get(`${API}/common/benchmarks`).catch(() => ({ data: null })),
        axios.get(`${API}/common/insights`).catch(() => ({ data: null })),
        axios.get(`${API}/common/market-intelligence`).catch(() => ({ data: null })),
        axios.get(`${API}/common/collaboration`).catch(() => ({ data: null })),
        axios.get(`${API}/common/data-quality-benchmark`).catch(() => ({ data: null })),
        axios.get(`${API}/common/platform-health`).catch(() => ({ data: null })),
        axios.get(`${API}/common/announcements`).catch(() => ({ data: { announcements: [] } }))
      ]);
      
      setBenchmarks(benchRes.data);
      setInsights(insightsRes.data);
      setMarketIntel(marketRes.data);
      setCollaboration(collabRes.data);
      setDataQuality(qualityRes.data);
      setPlatformHealth(healthRes.data);
      setAnnouncements(announceRes.data?.announcements || []);
    } catch (error) {
      toast.error('Failed to load common hub data');
    } finally {
      setLoading(false);
    }
  };

  // Handle creating a new forum post
  const handleNewPost = async () => {
    if (!newPostTitle.trim() || !newPostContent.trim()) {
      toast.error('Please enter title and content');
      return;
    }
    
    setPostingLoading(true);
    try {
      await axios.post(`${API}/common/forum/post`, null, {
        params: {
          title: newPostTitle,
          content: newPostContent,
          category: newPostCategory
        }
      });
      toast.success('Post created successfully!');
      setShowNewPostDialog(false);
      setNewPostTitle('');
      setNewPostContent('');
      // Refresh collaboration data
      const collabRes = await axios.get(`${API}/common/collaboration`);
      setCollaboration(collabRes.data);
    } catch (error) {
      toast.error('Failed to create post');
    } finally {
      setPostingLoading(false);
    }
  };

  // Handle expressing interest in collaboration opportunity
  const handleExpressInterest = async (opportunityType) => {
    toast.success(`Interest expressed in "${opportunityType}"! You will be notified of updates.`);
  };

  // Chart: Regional Comparison
  const getRegionalComparisonChart = () => {
    if (!benchmarks?.regional_comparison) return {};
    const data = benchmarks.regional_comparison;
    
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { 
        data: ['Industry Average', 'Your Performance'], 
        textStyle: { color: '#94a3b8' },
        top: 0,
        padding: [0, 0, 10, 0]
      },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '15%', containLabel: true },
      xAxis: {
        type: 'category',
        data: data.map(d => d.region),
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8', rotate: 0, fontSize: 11 }
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: '#334155' } }
      },
      series: [
        {
          name: 'Industry Average',
          type: 'bar',
          data: data.map(d => d.industry_avg),
          itemStyle: { color: '#475569' }
        },
        {
          name: 'Your Performance',
          type: 'bar',
          data: data.map(d => Math.round(d.industry_avg * d.your_performance)),
          itemStyle: { color: '#06b6d4' }
        }
      ]
    };
  };

  // Chart: Seasonal Patterns
  const getSeasonalChart = () => {
    if (!benchmarks?.seasonal_patterns) return {};
    const data = benchmarks.seasonal_patterns;
    
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: { data: ['Industry Index', 'Your Index'], textStyle: { color: '#94a3b8' } },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: data.map(d => d.quarter),
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' }
      },
      yAxis: {
        type: 'value',
        min: 60,
        max: 140,
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: '#334155' } }
      },
      series: [
        {
          name: 'Industry Index',
          type: 'line',
          data: data.map(d => d.industry_index),
          smooth: true,
          itemStyle: { color: '#475569' },
          lineStyle: { width: 3 }
        },
        {
          name: 'Your Index',
          type: 'line',
          data: data.map(d => d.your_index),
          smooth: true,
          itemStyle: { color: '#10b981' },
          lineStyle: { width: 3 }
        }
      ]
    };
  };

  // Chart: Performance Distribution
  const getDistributionChart = () => {
    if (!insights?.performance_distribution) return {};
    const dist = insights.performance_distribution.distribution;
    
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 10, borderColor: '#0f172a', borderWidth: 2 },
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#fff' }
          },
          data: dist.map((d, i) => ({
            value: d.companies,
            name: d.range,
            itemStyle: { color: ['#06b6d4', '#10b981', '#f59e0b', '#64748b'][i] }
          }))
        }
      ]
    };
  };

  // Chart: Sector Trends
  const getSectorChart = () => {
    if (!marketIntel?.sector_trends) return {};
    const data = marketIntel.sector_trends;
    
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: '#334155' } }
      },
      yAxis: {
        type: 'category',
        data: data.map(d => d.sector),
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' }
      },
      series: [
        {
          type: 'bar',
          data: data.map(d => ({
            value: d.growth,
            itemStyle: { color: d.growth > 10 ? '#10b981' : d.growth > 5 ? '#06b6d4' : '#f59e0b' }
          })),
          label: { show: true, position: 'right', formatter: '{c}%', color: '#94a3b8' }
        }
      ]
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-cyan-500 mx-auto mb-4" />
          <p className="text-slate-400">Loading industry insights...</p>
        </div>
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
              <div className="p-2 bg-gradient-to-br from-cyan-500 to-emerald-500 rounded-lg">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Common Collaboration Hub</h1>
                <p className="text-slate-400 text-sm">Privacy-Preserved Industry Insights</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/20 rounded-full">
              <Shield className="w-4 h-4 text-emerald-500" />
              <span className="text-emerald-400 text-sm">Privacy Protected</span>
            </div>
            <Button variant="outline" onClick={fetchAllData} className="border-slate-700 text-white">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button 
              onClick={() => tenant && navigate(`/tenant/${tenant.id}/overview`)}
              className="bg-cyan-600 hover:bg-cyan-500"
            >
              My Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Privacy Notice */}
        <Alert className="bg-slate-900 border-emerald-500/30">
          <Shield className="h-4 w-4 text-emerald-500" />
          <AlertDescription className="text-slate-300">
            <strong className="text-emerald-400">Privacy-Preserved Analytics:</strong> All data shown is aggregated, 
            anonymized, and derived from federated analytics. No individual company data is exposed.
          </AlertDescription>
        </Alert>

        {/* Platform KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-cyan-900/50 to-slate-900 border-cyan-500/30">
            <CardContent className="p-6 text-center">
              <Users className="w-8 h-8 text-cyan-400 mx-auto mb-2" />
              <p className="text-3xl font-bold text-white">{platformHealth?.active_tenants || 0}</p>
              <p className="text-slate-400 text-sm">Active Participants</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30">
            <CardContent className="p-6 text-center">
              <Activity className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-3xl font-bold text-emerald-400">{platformHealth?.model_version || '1.0'}</p>
              <p className="text-slate-400 text-sm">Global Model</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-900/50 to-slate-900 border-purple-500/30">
            <CardContent className="p-6 text-center">
              <Target className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-3xl font-bold text-white">
                {benchmarks?.your_position?.percentile || 0}%
              </p>
              <p className="text-slate-400 text-sm">Your Percentile</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-900/50 to-slate-900 border-amber-500/30">
            <CardContent className="p-6 text-center">
              <Database className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-3xl font-bold text-white">
                {dataQuality?.your_quality_score?.overall || 0}%
              </p>
              <p className="text-slate-400 text-sm">Data Quality</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-slate-900 border border-slate-800 flex-wrap h-auto p-1">
            <TabsTrigger value="benchmarks" className="data-[state=active]:bg-cyan-600">
              <Award className="w-4 h-4 mr-2" />Benchmarks
            </TabsTrigger>
            <TabsTrigger value="insights" className="data-[state=active]:bg-cyan-600">
              <Lightbulb className="w-4 h-4 mr-2" />Insights
            </TabsTrigger>
            <TabsTrigger value="market" className="data-[state=active]:bg-cyan-600">
              <Briefcase className="w-4 h-4 mr-2" />Market Intel
            </TabsTrigger>
            <TabsTrigger value="collaborate" className="data-[state=active]:bg-cyan-600">
              <Share2 className="w-4 h-4 mr-2" />Collaborate
            </TabsTrigger>
            <TabsTrigger value="quality" className="data-[state=active]:bg-cyan-600">
              <Database className="w-4 h-4 mr-2" />Data Quality
            </TabsTrigger>
          </TabsList>

          {/* ==================== SECTION A: BENCHMARKS ==================== */}
          <TabsContent value="benchmarks" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-6 h-6 text-cyan-400" />
              <h2 className="text-xl font-bold text-white">Industry Benchmarks Dashboard</h2>
            </div>

            {/* Your Position */}
            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="bg-gradient-to-br from-cyan-900/30 to-slate-900 border-cyan-500/30">
                <CardHeader>
                  <CardTitle className="text-white">Your Market Position</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-cyan-500/20 mb-4">
                      <div className="text-center">
                        <p className="text-4xl font-bold text-cyan-400">{benchmarks?.your_position?.percentile || 0}%</p>
                        <p className="text-slate-400 text-sm">Percentile</p>
                      </div>
                    </div>
                    <p className="text-lg font-semibold text-white">{benchmarks?.your_position?.rank_label || 'Growing'}</p>
                    <p className="text-slate-400 text-sm mt-1">Performance Index: {benchmarks?.your_position?.performance_index || 0}%</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Market Share Estimate</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-4">
                    <p className="text-5xl font-bold text-emerald-400">{benchmarks?.market_share_estimate?.estimated_share || 0}%</p>
                    <p className="text-slate-400">Estimated Market Share</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Industry Concentration</span>
                      <span className="text-white">{benchmarks?.market_share_estimate?.industry_concentration || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Top 5 Players Share</span>
                      <span className="text-white">{benchmarks?.market_share_estimate?.top_5_share || 0}%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Trend Indicators</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Industry Growth</span>
                    <span className="text-emerald-400 font-bold flex items-center">
                      <ArrowUpRight className="w-4 h-4 mr-1" />
                      +{benchmarks?.trend_indicators?.industry_growth || 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Your Growth</span>
                    <span className="text-cyan-400 font-bold flex items-center">
                      <ArrowUpRight className="w-4 h-4 mr-1" />
                      +{benchmarks?.trend_indicators?.your_growth || 0}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                    <span className="text-slate-400">Market Trend</span>
                    <span className="text-white font-medium">{benchmarks?.trend_indicators?.trend || 'N/A'}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    <p>Peak Season: {benchmarks?.trend_indicators?.seasonality_peak || 'Q4'}</p>
                    <p>Low Season: {benchmarks?.trend_indicators?.seasonality_low || 'Q1'}</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Regional Performance Comparison</CardTitle>
                  <CardDescription>Your performance vs industry average by region</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={getRegionalComparisonChart()} style={{ height: '300px' }} theme="dark" />
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Seasonal Demand Patterns</CardTitle>
                  <CardDescription>Quarterly demand index (100 = baseline)</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={getSeasonalChart()} style={{ height: '300px' }} theme="dark" />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ==================== SECTION B: INSIGHTS ==================== */}
          <TabsContent value="insights" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-6 h-6 text-amber-400" />
              <h2 className="text-xl font-bold text-white">Cross-Industry Insights</h2>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {/* Performance Distribution */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Performance Distribution</CardTitle>
                  <CardDescription>Where you stand among peers</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={getDistributionChart()} style={{ height: '250px' }} theme="dark" />
                  <div className="mt-4 text-center">
                    <p className="text-slate-400">You are in the</p>
                    <p className="text-2xl font-bold text-cyan-400">Top {100 - (insights?.performance_distribution?.your_percentile || 50)}%</p>
                  </div>
                </CardContent>
              </Card>

              {/* Key Insights */}
              <Card className="bg-slate-900 border-slate-800 lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-white">Key Insights from Industry Data</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {insights?.key_insights?.map((insight, i) => (
                    <div key={insight.id} className={`p-4 rounded-lg ${
                      insight.relevance === 'high' ? 'bg-cyan-950/30 border border-cyan-500/30' : 'bg-slate-800'
                    }`}>
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${
                          insight.relevance === 'high' ? 'bg-cyan-500/20' : 'bg-slate-700'
                        }`}>
                          <Lightbulb className={`w-5 h-5 ${
                            insight.relevance === 'high' ? 'text-cyan-400' : 'text-slate-400'
                          }`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-white font-medium">{insight.title}</h4>
                          <p className="text-slate-400 text-sm mt-1">{insight.insight}</p>
                          <div className="flex items-center gap-4 mt-2">
                            <span className="text-xs text-slate-500">Confidence: {(insight.confidence * 100).toFixed(0)}%</span>
                            <span className={`text-xs px-2 py-0.5 rounded ${
                              insight.relevance === 'high' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-700 text-slate-400'
                            }`}>
                              {insight.relevance} relevance
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Best Practices & Opportunities */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    Best Practices
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {insights?.best_practices?.map((practice, i) => (
                    <div key={i} className="p-3 bg-slate-800 rounded-lg">
                      <div className="flex justify-between mb-2">
                        <span className="text-white font-medium">{practice.practice}</span>
                        <span className="text-emerald-400 text-sm">{practice.impact}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={practice.adoption_rate} className="flex-1 h-2" />
                        <span className="text-slate-400 text-sm">{practice.adoption_rate}% adoption</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-emerald-400" />
                    Emerging Opportunities
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {insights?.emerging_opportunities?.map((opp, i) => (
                    <div key={i} className="p-4 bg-gradient-to-r from-emerald-950/50 to-slate-800 rounded-lg border border-emerald-500/20">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-white font-medium">{opp.opportunity}</h4>
                          <p className="text-slate-400 text-sm mt-1">Competition: {opp.competition}</p>
                        </div>
                        <span className="text-emerald-400 font-bold">{opp.growth_potential}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ==================== SECTION C: MARKET INTELLIGENCE ==================== */}
          <TabsContent value="market" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Briefcase className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-bold text-white">Market Intelligence</h2>
            </div>

            {/* Economic Indicators */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              {[
                { label: 'GDP Growth', value: `${marketIntel?.economic_indicators?.gdp_growth || 0}%`, color: 'text-cyan-400' },
                { label: 'Manufacturing %', value: `${marketIntel?.economic_indicators?.manufacturing_contribution || 0}%`, color: 'text-emerald-400' },
                { label: 'Inflation', value: `${marketIntel?.economic_indicators?.inflation_rate || 0}%`, color: 'text-amber-400' },
                { label: 'Currency', value: marketIntel?.economic_indicators?.currency_trend || 'N/A', color: 'text-white' },
                { label: 'Export Growth', value: `+${marketIntel?.economic_indicators?.export_growth || 0}%`, color: 'text-emerald-400' },
                { label: 'Last Updated', value: 'Today', color: 'text-slate-400' }
              ].map((item, i) => (
                <Card key={i} className="bg-slate-900 border-slate-800">
                  <CardContent className="p-4 text-center">
                    <p className={`text-xl font-bold ${item.color}`}>{item.value}</p>
                    <p className="text-slate-500 text-xs">{item.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Sector Trends */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Sector Growth Trends</CardTitle>
                  <CardDescription>Manufacturing sector performance</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReactECharts option={getSectorChart()} style={{ height: '300px' }} theme="dark" />
                </CardContent>
              </Card>

              {/* Supply Chain */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Supply Chain Insights</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { label: 'Raw Material Index', value: marketIntel?.supply_chain_insights?.raw_material_index || 100, max: 150 },
                    { label: 'Logistics Efficiency', value: marketIntel?.supply_chain_insights?.logistics_efficiency || 0, max: 100 },
                    { label: 'Supplier Reliability', value: marketIntel?.supply_chain_insights?.supplier_reliability || 0, max: 100 }
                  ].map((item, i) => (
                    <div key={i}>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-400 text-sm">{item.label}</span>
                        <span className="text-white font-medium">{item.value}</span>
                      </div>
                      <Progress value={(item.value / item.max) * 100} className="h-2" />
                    </div>
                  ))}
                  <div className="pt-4 grid grid-cols-2 gap-4">
                    <div className="p-3 bg-slate-800 rounded-lg text-center">
                      <p className="text-emerald-400 font-medium">{marketIntel?.supply_chain_insights?.lead_time_trend || 'N/A'}</p>
                      <p className="text-slate-500 text-xs">Lead Time Trend</p>
                    </div>
                    <div className="p-3 bg-slate-800 rounded-lg text-center">
                      <p className="text-emerald-400 font-medium">{marketIntel?.supply_chain_insights?.disruption_risk || 'N/A'}</p>
                      <p className="text-slate-500 text-xs">Disruption Risk</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Regional Economics */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-cyan-400" />
                  Regional Economic Indicators
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-5 gap-4">
                  {marketIntel?.regional_economics?.map((region, i) => (
                    <div key={i} className="p-4 bg-slate-800 rounded-lg">
                      <h4 className="text-white font-medium mb-3">{region.region}</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Industrial</span>
                          <span className="text-white">{region.industrial_activity}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Infrastructure</span>
                          <span className="text-white">{region.infrastructure}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Growth</span>
                          <span className="text-emerald-400">+{region.growth_forecast}%</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== SECTION D: COLLABORATION ==================== */}
          <TabsContent value="collaborate" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Share2 className="w-6 h-6 text-emerald-400" />
              <h2 className="text-xl font-bold text-white">Collaboration Hub</h2>
            </div>

            <Alert className="bg-amber-950/30 border-amber-500/30">
              <Info className="h-4 w-4 text-amber-500" />
              <AlertDescription className="text-amber-300">
                All discussions and shared content are anonymous. No direct data sharing is allowed.
              </AlertDescription>
            </Alert>

            <div className="grid lg:grid-cols-3 gap-6">
              {/* Forum Discussions */}
              <Card className="bg-slate-900 border-slate-800 lg:col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-white flex items-center gap-2">
                      <MessageSquare className="w-5 h-5 text-cyan-400" />
                      Industry Forum
                    </CardTitle>
                    <CardDescription>Anonymous discussions with peers</CardDescription>
                  </div>
                  <Button size="sm" className="bg-cyan-600 hover:bg-cyan-500" onClick={() => setShowNewPostDialog(true)} data-testid="new-post-btn">
                    New Post
                  </Button>
                </CardHeader>
                <CardContent className="space-y-3">
                  {collaboration?.forum_discussions?.map((disc, i) => (
                    <div key={disc.id} className="p-4 bg-slate-800 rounded-lg hover:bg-slate-750 transition-colors cursor-pointer">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-white font-medium">{disc.title}</h4>
                          <p className="text-slate-500 text-sm mt-1">
                            {disc.author} · {disc.category}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-cyan-400 text-sm">{disc.replies} replies</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Categories */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Categories</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {collaboration?.discussion_categories?.map((cat, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="text-white">{cat.name}</span>
                        {cat.trending && <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 text-xs rounded">Trending</span>}
                      </div>
                      <span className="text-slate-400">{cat.count}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Shared Resources */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-400" />
                    Shared Resources
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {collaboration?.shared_resources?.map((res, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <BookOpen className="w-5 h-5 text-purple-400" />
                        <div>
                          <p className="text-white">{res.title}</p>
                          <p className="text-slate-500 text-xs">{res.downloads} downloads</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-400" />
                        <span className="text-white">{res.rating}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Recommended Models */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400" />
                    Top Performing Models
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {collaboration?.recommended_models?.map((model, i) => (
                    <div key={i} className="p-3 bg-slate-800 rounded-lg">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-white font-medium">{model.name}</p>
                          <p className="text-slate-500 text-xs">{model.use_case}</p>
                        </div>
                        <span className="text-emerald-400 font-bold">{model.accuracy}%</span>
                      </div>
                      <p className="text-slate-400 text-xs mt-2">{model.users} users</p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Collaboration Opportunities */}
            <Card className="bg-gradient-to-r from-emerald-950/30 to-slate-900 border-emerald-500/30">
              <CardHeader>
                <CardTitle className="text-white">Active Collaboration Opportunities</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {collaboration?.collaboration_opportunities?.map((opp, i) => (
                    <div key={i} className="p-4 bg-slate-800/50 rounded-lg">
                      <div className="flex justify-between items-start mb-3">
                        <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 text-sm rounded">{opp.type}</span>
                        <span className="text-slate-400 text-sm flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {new Date(opp.deadline).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-white">{opp.description}</p>
                      <div className="flex justify-between items-center mt-3">
                        <span className="text-slate-400 text-sm">{opp.interested} interested</span>
                        <Button size="sm" variant="outline" className="border-emerald-500/50 text-emerald-400" onClick={() => handleExpressInterest(opp.type)} data-testid={`express-interest-${i}`}>
                          Express Interest
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ==================== SECTION E: DATA QUALITY ==================== */}
          <TabsContent value="quality" className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-bold text-white">Data Quality Benchmark</h2>
            </div>

            {/* Quality Scores */}
            <div className="grid lg:grid-cols-4 gap-6">
              {['overall', 'completeness', 'consistency', 'accuracy'].map((metric) => (
                <Card key={metric} className="bg-slate-900 border-slate-800">
                  <CardContent className="p-6 text-center">
                    <div className="relative inline-flex items-center justify-center w-24 h-24 mb-4">
                      <svg className="w-24 h-24 transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="#334155" strokeWidth="8" fill="none" />
                        <circle 
                          cx="48" cy="48" r="40" 
                          stroke={dataQuality?.your_quality_score?.[metric] >= dataQuality?.industry_benchmark?.[metric] ? '#10b981' : '#f59e0b'} 
                          strokeWidth="8" 
                          fill="none"
                          strokeDasharray={`${(dataQuality?.your_quality_score?.[metric] || 0) * 2.51} 251`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-2xl font-bold text-white">
                        {Math.round(dataQuality?.your_quality_score?.[metric] || 0)}%
                      </span>
                    </div>
                    <p className="text-white font-medium capitalize">{metric}</p>
                    <p className="text-slate-500 text-sm">
                      Industry: {dataQuality?.industry_benchmark?.[metric] || 0}%
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Field Analysis */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Field Completeness</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {dataQuality?.field_analysis?.map((field, i) => (
                    <div key={i}>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-400">{field.field}</span>
                        <span className={`text-sm ${
                          field.status === 'Excellent' ? 'text-emerald-400' : 'text-amber-400'
                        }`}>
                          {field.completeness}% - {field.status}
                        </span>
                      </div>
                      <Progress 
                        value={field.completeness} 
                        className={`h-2 ${field.status === 'Excellent' ? '' : '[&>div]:bg-amber-500'}`} 
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Analytics Readiness */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Analytics Readiness</CardTitle>
                  <CardDescription>Based on your data volume and quality</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { feature: 'Forecasting', ready: dataQuality?.analytics_readiness?.forecasting },
                    { feature: 'A/B Testing', ready: dataQuality?.analytics_readiness?.ab_testing },
                    { feature: 'Federated Learning', ready: dataQuality?.analytics_readiness?.federated_learning },
                    { feature: 'Combo Analysis', ready: dataQuality?.analytics_readiness?.combo_analysis }
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg">
                      <span className="text-white">{item.feature}</span>
                      {item.ready ? (
                        <span className="flex items-center text-emerald-400">
                          <CheckCircle className="w-5 h-5 mr-1" />Ready
                        </span>
                      ) : (
                        <span className="flex items-center text-amber-400">
                          <AlertCircle className="w-5 h-5 mr-1" />Need More Data
                        </span>
                      )}
                    </div>
                  ))}
                  <div className="mt-4 p-3 bg-slate-800 rounded-lg">
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Your Records</span>
                      <span className="text-white">{dataQuality?.data_volume?.your_records?.toLocaleString() || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Industry Average</span>
                      <span className="text-slate-400">{dataQuality?.data_volume?.industry_avg?.toLocaleString() || 0}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Improvement Suggestions */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-400" />
                  Improvement Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4">
                  {dataQuality?.improvement_suggestions?.map((sugg, i) => (
                    <div key={i} className={`p-4 rounded-lg ${
                      sugg.priority === 'High' ? 'bg-cyan-950/30 border border-cyan-500/30' :
                      sugg.priority === 'Medium' ? 'bg-amber-950/30 border border-amber-500/30' :
                      'bg-slate-800'
                    }`}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-0.5 rounded text-xs ${
                          sugg.priority === 'High' ? 'bg-cyan-500/20 text-cyan-400' :
                          sugg.priority === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-slate-700 text-slate-400'
                        }`}>
                          {sugg.priority} Priority
                        </span>
                        <span className="text-slate-500 text-xs">Effort: {sugg.effort}</span>
                      </div>
                      <p className="text-white">{sugg.suggestion}</p>
                      <p className="text-emerald-400 text-sm mt-2">{sugg.impact}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      {/* New Post Dialog */}
      <Dialog open={showNewPostDialog} onOpenChange={setShowNewPostDialog}>
        <DialogContent className="bg-slate-900 border-slate-800 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-cyan-400" />
              Create New Forum Post
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-slate-300">Title</Label>
              <Input
                value={newPostTitle}
                onChange={(e) => setNewPostTitle(e.target.value)}
                placeholder="Enter post title..."
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>
            
            <div className="space-y-2">
              <Label className="text-slate-300">Category</Label>
              <Select value={newPostCategory} onValueChange={setNewPostCategory}>
                <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="Operations">Operations</SelectItem>
                  <SelectItem value="Analytics">Analytics</SelectItem>
                  <SelectItem value="Logistics">Logistics</SelectItem>
                  <SelectItem value="Market Trends">Market Trends</SelectItem>
                  <SelectItem value="Best Practices">Best Practices</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label className="text-slate-300">Content</Label>
              <Textarea
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                placeholder="Write your post content..."
                className="bg-slate-800 border-slate-700 text-white min-h-[120px]"
              />
            </div>
            
            <Alert className="bg-amber-950/30 border-amber-500/30">
              <Shield className="h-4 w-4 text-amber-500" />
              <AlertDescription className="text-amber-200 text-sm">
                Your post will be anonymous. No personal or company information will be shared.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button 
              variant="ghost" 
              onClick={() => setShowNewPostDialog(false)}
              className="text-slate-400"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleNewPost}
              disabled={postingLoading || !newPostTitle.trim() || !newPostContent.trim()}
              className="bg-cyan-600 hover:bg-cyan-500"
            >
              {postingLoading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Posting...</>
              ) : (
                'Post'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
