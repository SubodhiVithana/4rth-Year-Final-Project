/**
 * FederatedHub - Advanced Federated Learning Dashboard
 * =====================================================
 * 
 * Features:
 * - Weighted FedAvg aggregation controls
 * - Differential privacy settings (epsilon/delta)
 * - Model convergence tracking with visualization
 * - Real-time collaboration indicators
 * - Privacy budget monitoring
 */

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Slider } from '../../components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { 
  Globe, Cpu, Users, TrendingUp, Loader2, Shield, 
  Activity, Lock, BarChart3, Settings2, Wifi, WifiOff,
  CheckCircle, AlertTriangle, Target
} from 'lucide-react';
import { toast } from 'sonner';
import ReactECharts from 'echarts-for-react';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function FederatedHub() {
  const { tenantId } = useParams();
  
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [convergence, setConvergence] = useState(null);
  const [privacyReport, setPrivacyReport] = useState(null);
  const [training, setTraining] = useState(false);
  const [joining, setJoining] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  
  // WebSocket connection state
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const wsRef = useRef(null);
  
  // Training configuration
  const [trainConfig, setTrainConfig] = useState({
    privacy_budget: 1.0,
    delta: 0.00001,
    clip_norm: 1.0,
    include_in_global: true
  });
  
  // Aggregation configuration
  const [aggConfig, setAggConfig] = useState({
    aggregation_method: 'weighted_fedavg',
    weight_by: 'samples',
    min_participants: 2,
    convergence_threshold: 0.01
  });

  useEffect(() => {
    fetchAllData();
    connectWebSocket();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [tenantId]);

  const connectWebSocket = () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    
    const wsUrl = `${import.meta.env.VITE_BACKEND_URL.replace('http', 'ws')}/ws/${tenantId}?token=${token}`;
    
    try {
      wsRef.current = new WebSocket(wsUrl);
      
      wsRef.current.onopen = () => {
        setWsConnected(true);
        console.log('WebSocket connected');
      };
      
      wsRef.current.onmessage = (event) => {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      };
      
      wsRef.current.onclose = () => {
        setWsConnected(false);
        // Attempt reconnection after 5 seconds
        setTimeout(connectWebSocket, 5000);
      };
      
      wsRef.current.onerror = () => {
        setWsConnected(false);
      };
    } catch (error) {
      console.error('WebSocket connection failed:', error);
    }
  };

  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'connected':
        setOnlineUsers(data.online_users || []);
        break;
      case 'user_joined':
      case 'user_left':
        setOnlineUsers(data.online_users || []);
        break;
      case 'activity':
        if (data.activity_type === 'federated_joined' || data.activity_type === 'model_trained') {
          toast.info(`${data.triggered_by || 'A user'} ${data.activity_type === 'federated_joined' ? 'joined the federated round' : 'trained a model'}`);
          fetchAllData();
        }
        break;
      case 'data_update':
        if (data.update_type === 'model_metrics') {
          fetchAllData();
        }
        break;
      default:
        break;
    }
  };

  const fetchAllData = async () => {
    try {
      const [statusRes, convergenceRes, privacyRes] = await Promise.all([
        axios.get(`${API}/tenant/${tenantId}/federated/status`),
        axios.get(`${API}/tenant/${tenantId}/federated/convergence`).catch(() => null),
        axios.get(`${API}/tenant/${tenantId}/federated/privacy-report`).catch(() => null)
      ]);
      
      setStatus(statusRes.data);
      if (convergenceRes) setConvergence(convergenceRes.data);
      if (privacyRes) setPrivacyReport(privacyRes.data);
    } catch (error) {
      toast.error('Failed to fetch federated status');
    } finally {
      setLoading(false);
    }
  };

  const handleTrainLocal = async () => {
    setTraining(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/federated/train-local`, trainConfig);
      toast.success('Local model trained with differential privacy!');
      fetchAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to train model');
    } finally {
      setTraining(false);
    }
  };

  const handleJoinRound = async () => {
    setJoining(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/federated/join`, aggConfig);
      toast.success('Successfully joined federated round!');
      fetchAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to join round');
    } finally {
      setJoining(false);
    }
  };

  // Convergence chart options
  const getConvergenceChartOptions = () => {
    if (!convergence?.chart_data) return {};
    
    const { rounds, mae_values, mape_values, participant_counts } = convergence.chart_data;
    
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['MAE', 'MAPE', 'Participants'],
        textStyle: { color: '#94a3b8' }
      },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'category',
        data: rounds.map(r => `Round ${r}`),
        axisLine: { lineStyle: { color: '#475569' } },
        axisLabel: { color: '#94a3b8' }
      },
      yAxis: [
        {
          type: 'value',
          name: 'Error',
          axisLine: { lineStyle: { color: '#475569' } },
          axisLabel: { color: '#94a3b8' },
          splitLine: { lineStyle: { color: '#334155' } }
        },
        {
          type: 'value',
          name: 'Participants',
          axisLine: { lineStyle: { color: '#475569' } },
          axisLabel: { color: '#94a3b8' }
        }
      ],
      series: [
        {
          name: 'MAE',
          type: 'line',
          data: mae_values,
          smooth: true,
          itemStyle: { color: '#06b6d4' }
        },
        {
          name: 'MAPE',
          type: 'line',
          data: mape_values,
          smooth: true,
          itemStyle: { color: '#10b981' }
        },
        {
          name: 'Participants',
          type: 'bar',
          yAxisIndex: 1,
          data: participant_counts,
          itemStyle: { color: '#8b5cf6', opacity: 0.5 }
        }
      ]
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="federated-hub-page">
      {/* Header with connection status */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-white">Federated Hub</h1>
          <p className="text-slate-400 mt-1">Privacy-preserving collaborative machine learning</p>
        </div>
        <div className="flex items-center gap-4">
          {/* Online users indicator */}
          <div className="flex items-center gap-2 text-sm">
            {wsConnected ? (
              <><Wifi className="w-4 h-4 text-green-500" /><span className="text-green-400">Live</span></>
            ) : (
              <><WifiOff className="w-4 h-4 text-red-500" /><span className="text-red-400">Offline</span></>
            )}
            {onlineUsers.length > 0 && (
              <span className="text-slate-400">({onlineUsers.length} online)</span>
            )}
          </div>
        </div>
      </div>

      {/* Privacy & Convergence Status Alerts */}
      <div className="grid md:grid-cols-2 gap-4">
        <Alert className="bg-emerald-950/30 border-emerald-500/30">
          <Shield className="h-4 w-4 text-emerald-500" />
          <AlertDescription className="text-emerald-300">
            <strong>Differential Privacy Active:</strong> Your data is protected with (ε={trainConfig.privacy_budget}, δ={trainConfig.delta})-DP guarantees.
          </AlertDescription>
        </Alert>
        
        {convergence?.convergence_status && (
          <Alert className={`${
            convergence.convergence_status.converged 
              ? 'bg-green-950/30 border-green-500/30' 
              : convergence.convergence_status.trend === 'converging'
                ? 'bg-cyan-950/30 border-cyan-500/30'
                : 'bg-yellow-950/30 border-yellow-500/30'
          }`}>
            {convergence.convergence_status.converged ? (
              <CheckCircle className="h-4 w-4 text-green-500" />
            ) : convergence.convergence_status.trend === 'converging' ? (
              <Target className="h-4 w-4 text-cyan-500" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            )}
            <AlertDescription className={`${
              convergence.convergence_status.converged ? 'text-green-300' 
                : convergence.convergence_status.trend === 'converging' ? 'text-cyan-300' 
                : 'text-yellow-300'
            }`}>
              <strong>Convergence:</strong> {
                convergence.convergence_status.converged 
                  ? 'Model has converged!' 
                  : `${convergence.convergence_status.trend} at ${convergence.convergence_status.convergence_rate}%/round`
              }
              {convergence.convergence_status.rounds_to_convergence && (
                <span> (~{convergence.convergence_status.rounds_to_convergence} rounds remaining)</span>
              )}
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Tabs for different sections */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-800 border-slate-700">
          <TabsTrigger value="overview" className="data-[state=active]:bg-slate-700">
            <BarChart3 className="w-4 h-4 mr-2" />Overview
          </TabsTrigger>
          <TabsTrigger value="training" className="data-[state=active]:bg-slate-700">
            <Cpu className="w-4 h-4 mr-2" />Training
          </TabsTrigger>
          <TabsTrigger value="convergence" className="data-[state=active]:bg-slate-700">
            <Activity className="w-4 h-4 mr-2" />Convergence
          </TabsTrigger>
          <TabsTrigger value="privacy" className="data-[state=active]:bg-slate-700">
            <Lock className="w-4 h-4 mr-2" />Privacy
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Local Model */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-cyan-400 flex items-center gap-2">
                  <Cpu className="w-5 h-5" />Local Model
                </CardTitle>
                <CardDescription>Your private model trained on local data</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">Version</p>
                    <p className="text-xl font-bold text-white">{status?.local_model?.version || 'Not trained'}</p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">Quality Score</p>
                    <p className="text-xl font-bold text-cyan-400">
                      {status?.local_model?.quality_score ? `${(status.local_model.quality_score * 100).toFixed(0)}%` : 'N/A'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">MAE</p>
                    <p className="text-xl font-bold text-white">{status?.local_model?.mae || 'N/A'}</p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">Samples Used</p>
                    <p className="text-xl font-bold text-white">{status?.local_model?.samples_used?.toLocaleString() || 'N/A'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Global Model */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-emerald-400 flex items-center gap-2">
                  <Globe className="w-5 h-5" />Global Model
                </CardTitle>
                <CardDescription>Federated model from all participants</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">Version</p>
                    <p className="text-xl font-bold text-white">{status?.global_model?.version || '1.0.0'}</p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">Participants</p>
                    <p className="text-xl font-bold text-emerald-400 flex items-center gap-2">
                      <Users className="w-5 h-5" />{status?.global_model?.participants || 0}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">MAE</p>
                    <p className="text-xl font-bold text-white">{status?.global_model?.mae || 'N/A'}</p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-sm">Total Rounds</p>
                    <p className="text-xl font-bold text-white">{status?.global_model?.total_rounds || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card className="bg-gradient-to-r from-emerald-900/50 to-cyan-900/50 border-emerald-500/30">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-white mb-2">Join Federated Learning</h3>
                  <p className="text-slate-300">Contribute your model to improve accuracy for everyone.</p>
                </div>
                <div className="flex gap-4">
                  <Button
                    onClick={handleTrainLocal}
                    disabled={training}
                    variant="outline"
                    className="border-cyan-500 text-cyan-400 hover:bg-cyan-500/10"
                    data-testid="train-local-btn"
                  >
                    {training ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Cpu className="mr-2 h-4 w-4" />}
                    Train Local
                  </Button>
                  <Button
                    onClick={handleJoinRound}
                    disabled={joining || !status?.local_model?.ready_for_aggregation}
                    className="bg-emerald-600 hover:bg-emerald-500"
                    data-testid="join-round-btn"
                  >
                    {joining ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <TrendingUp className="mr-2 h-4 w-4" />}
                    Join Round
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Training Configuration Tab */}
        <TabsContent value="training" className="space-y-6">
          {/* Privacy Budget Explanation Card */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-purple-400" />
                The Privacy Budget: Epsilon (ε)
              </CardTitle>
              <CardDescription>
                The epsilon slider controls the <strong className="text-white">privacy-accuracy tradeoff</strong>:
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Epsilon (ε)</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Privacy Level</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Noise Amount</th>
                      <th className="text-left py-3 px-4 text-slate-400 font-medium">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-800 hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono text-purple-400 font-bold">0.1</td>
                      <td className="py-3 px-4 text-emerald-400">Very High Privacy</td>
                      <td className="py-3 px-4 text-slate-300">Lots of noise</td>
                      <td className="py-3 px-4 text-amber-400">Lower accuracy</td>
                    </tr>
                    <tr className="border-b border-slate-800 hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono text-purple-400 font-bold">0.5</td>
                      <td className="py-3 px-4 text-emerald-400">High Privacy</td>
                      <td className="py-3 px-4 text-slate-300">Moderate noise</td>
                      <td className="py-3 px-4 text-slate-300">Moderate accuracy</td>
                    </tr>
                    <tr className="border-b border-slate-800 hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono text-purple-400 font-bold">1.0</td>
                      <td className="py-3 px-4 text-cyan-400">Balanced</td>
                      <td className="py-3 px-4 text-slate-300">Standard noise</td>
                      <td className="py-3 px-4 text-cyan-400">Good accuracy</td>
                    </tr>
                    <tr className="hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono text-purple-400 font-bold">2.0</td>
                      <td className="py-3 px-4 text-amber-400">Low Privacy</td>
                      <td className="py-3 px-4 text-slate-300">Little noise</td>
                      <td className="py-3 px-4 text-emerald-400">High accuracy</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-4 p-3 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">
                  <strong className="text-white">Recommended:</strong> Start with ε = 1.0 for a balanced approach. 
                  Use lower values (0.1-0.5) for sensitive data, higher values (2.0+) when accuracy is critical.
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Privacy Settings */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Lock className="w-5 h-5 text-purple-400" />
                  Differential Privacy Settings
                </CardTitle>
                <CardDescription>Configure privacy guarantees for your model</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <Label className="text-slate-300">Privacy Budget (ε)</Label>
                    <span className="text-cyan-400 font-mono">{trainConfig.privacy_budget.toFixed(1)}</span>
                  </div>
                  <Slider
                    value={[trainConfig.privacy_budget]}
                    onValueChange={([v]) => setTrainConfig(prev => ({ ...prev, privacy_budget: v }))}
                    min={0.1}
                    max={10}
                    step={0.1}
                    className="py-2"
                  />
                  <p className="text-xs text-slate-500">Lower = stronger privacy, higher = better accuracy</p>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <Label className="text-slate-300">Gradient Clip Norm</Label>
                    <span className="text-cyan-400 font-mono">{trainConfig.clip_norm.toFixed(1)}</span>
                  </div>
                  <Slider
                    value={[trainConfig.clip_norm]}
                    onValueChange={([v]) => setTrainConfig(prev => ({ ...prev, clip_norm: v }))}
                    min={0.1}
                    max={5}
                    step={0.1}
                    className="py-2"
                  />
                  <p className="text-xs text-slate-500">Bounds sensitivity for privacy</p>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-slate-300">Include in Global Model</Label>
                    <p className="text-xs text-slate-500">Share weights after training</p>
                  </div>
                  <Switch
                    checked={trainConfig.include_in_global}
                    onCheckedChange={(v) => setTrainConfig(prev => ({ ...prev, include_in_global: v }))}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Aggregation Settings */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Settings2 className="w-5 h-5 text-emerald-400" />
                  Aggregation Settings
                </CardTitle>
                <CardDescription>Configure how models are combined</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label className="text-slate-300">Aggregation Method</Label>
                  <Select
                    value={aggConfig.aggregation_method}
                    onValueChange={(v) => setAggConfig(prev => ({ ...prev, aggregation_method: v }))}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weighted_fedavg">Weighted FedAvg</SelectItem>
                      <SelectItem value="fedavg">Standard FedAvg</SelectItem>
                      <SelectItem value="fedprox">FedProx</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300">Weight By</Label>
                  <Select
                    value={aggConfig.weight_by}
                    onValueChange={(v) => setAggConfig(prev => ({ ...prev, weight_by: v }))}
                  >
                    <SelectTrigger className="bg-slate-800 border-slate-700">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="samples">Sample Count</SelectItem>
                      <SelectItem value="quality">Data Quality</SelectItem>
                      <SelectItem value="uniform">Uniform (Equal)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500">How to weight each participant's contribution</p>
                </div>

                <Button
                  onClick={handleTrainLocal}
                  disabled={training}
                  className="w-full bg-cyan-600 hover:bg-cyan-500"
                >
                  {training ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Cpu className="mr-2 h-4 w-4" />}
                  Train with These Settings
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Convergence Tab */}
        <TabsContent value="convergence" className="space-y-6">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Model Convergence Tracking</CardTitle>
              <CardDescription>Monitor how the global model improves over rounds</CardDescription>
            </CardHeader>
            <CardContent>
              {convergence?.chart_data?.rounds?.length > 0 ? (
                <ReactECharts 
                  option={getConvergenceChartOptions()} 
                  style={{ height: '400px' }}
                  theme="dark"
                />
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-500">
                  <p>No convergence data yet. Join more rounds to see trends.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Convergence Stats */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4 text-center">
                <p className="text-slate-400 text-sm">Total Rounds</p>
                <p className="text-2xl font-bold text-white">{convergence?.total_rounds || 0}</p>
              </CardContent>
            </Card>
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4 text-center">
                <p className="text-slate-400 text-sm">Convergence Rate</p>
                <p className="text-2xl font-bold text-cyan-400">
                  {convergence?.convergence_status?.convergence_rate || 0}%
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4 text-center">
                <p className="text-slate-400 text-sm">Status</p>
                <p className={`text-2xl font-bold ${
                  convergence?.convergence_status?.converged ? 'text-green-400' : 'text-yellow-400'
                }`}>
                  {convergence?.convergence_status?.converged ? 'Converged' : 'Training'}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-4 text-center">
                <p className="text-slate-400 text-sm">Est. Rounds Left</p>
                <p className="text-2xl font-bold text-purple-400">
                  {convergence?.convergence_status?.rounds_to_convergence || '∞'}
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Privacy Tab */}
        <TabsContent value="privacy" className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Current Privacy Settings */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Current Privacy Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-800 rounded-lg text-center">
                    <p className="text-slate-400 text-sm">Epsilon (ε)</p>
                    <p className="text-2xl font-bold text-purple-400">
                      {privacyReport?.current_model?.epsilon || trainConfig.privacy_budget}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg text-center">
                    <p className="text-slate-400 text-sm">Delta (δ)</p>
                    <p className="text-2xl font-bold text-purple-400">
                      {privacyReport?.current_model?.delta || trainConfig.delta}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg text-center">
                    <p className="text-slate-400 text-sm">Clip Norm</p>
                    <p className="text-2xl font-bold text-purple-400">
                      {privacyReport?.current_model?.clip_norm || trainConfig.clip_norm}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cumulative Privacy Budget */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Privacy Budget Usage</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-400">Used</span>
                    <span className="text-white">
                      {privacyReport?.cumulative_privacy?.composed_epsilon?.toFixed(2) || 0} / 10.0
                    </span>
                  </div>
                  <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${
                        (privacyReport?.cumulative_privacy?.composed_epsilon || 0) > 8 
                          ? 'bg-red-500' 
                          : (privacyReport?.cumulative_privacy?.composed_epsilon || 0) > 5 
                            ? 'bg-yellow-500' 
                            : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(100, ((privacyReport?.cumulative_privacy?.composed_epsilon || 0) / 10) * 100)}%` }}
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-xs">Rounds Participated</p>
                    <p className="text-lg font-bold text-white">
                      {privacyReport?.cumulative_privacy?.total_rounds_participated || 0}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-xs">Status</p>
                    <p className={`text-lg font-bold ${
                      privacyReport?.cumulative_privacy?.compliance_status === 'compliant' 
                        ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {privacyReport?.cumulative_privacy?.compliance_status === 'compliant' 
                        ? 'Compliant' : 'Over Budget'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recommendations */}
          {privacyReport?.recommendations && (
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Privacy Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {privacyReport.recommendations.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2 text-slate-300">
                      <CheckCircle className="w-4 h-4 text-emerald-500 mt-1 flex-shrink-0" />
                      {rec}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* How It Works */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">How Federated Learning Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '1', title: 'Train Locally', desc: 'Train model on your private data with DP noise', icon: Cpu },
              { step: '2', title: 'Share Weights', desc: 'Only encrypted model parameters are sent', icon: Lock },
              { step: '3', title: 'Aggregate', desc: 'Server combines using weighted FedAvg', icon: Globe },
              { step: '4', title: 'Improve', desc: 'Everyone benefits from collective learning', icon: TrendingUp }
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-3">
                  <item.icon className="w-6 h-6 text-cyan-500" />
                </div>
                <h4 className="text-white font-medium">{item.title}</h4>
                <p className="text-slate-500 text-sm mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
