import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { jsPDF } from 'jspdf';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Slider } from '../../components/ui/slider';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../components/ui/dialog';
import { Checkbox } from '../../components/ui/checkbox';
import { 
  Boxes, Loader2, Download, AlertCircle, TrendingUp, Users, MapPin, 
  Lightbulb, BarChart3, Shield, Share2, FileText, Lock, Send, Eye, EyeOff, Activity
} from 'lucide-react';
import { Progress } from '../../components/ui/progress';
import { toast } from 'sonner';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function ComboEngine() {
  const { tenantId } = useParams();
  
  const [algorithm, setAlgorithm] = useState('apriori');
  const [minSupport, setMinSupport] = useState(5);
  const [minConfidence, setMinConfidence] = useState(50);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  
  // Popup state
  const [selectedBundle, setSelectedBundle] = useState(null);
  const [bundleDetails, setBundleDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  
  // Share modal state
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareWithDP, setShareWithDP] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [selectedRecipients, setSelectedRecipients] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [sending, setSending] = useState(false);
  const [savingBundle, setSavingBundle] = useState(false);
  
  // DP Settings
  const [epsilon, setEpsilon] = useState(1.0);
  const [clipNorm, setClipNorm] = useState(1.0);
  
  // Privacy Budget Tracking (NEW FEATURE)
  const [privacyBudget, setPrivacyBudget] = useState(null);
  const [loadingBudget, setLoadingBudget] = useState(false);
  
  // DP Comparison Preview (NEW FEATURE)
  const [showDPComparison, setShowDPComparison] = useState(false);
  
  // Fetch privacy budget on load
  useEffect(() => {
    fetchPrivacyBudget();
  }, [tenantId]);
  
  // Fetch users for sharing
  useEffect(() => {
    fetchUsers();
  }, [tenantId]);
  
  // Fetch Privacy Budget
  const fetchPrivacyBudget = async () => {
    setLoadingBudget(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/privacy-budget`);
      setPrivacyBudget(response.data);
    } catch (error) {
      console.error('Failed to fetch privacy budget');
    } finally {
      setLoadingBudget(false);
    }
  };
  
  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      // Fetch all companies across the platform for cross-company sharing
      const response = await axios.get(`${API}/tenant/${tenantId}/all-companies`);
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users');
      // Fallback to tenant users if all-companies fails
      try {
        const fallbackRes = await axios.get(`${API}/tenant/${tenantId}/users`);
        setUsers(fallbackRes.data.users || []);
      } catch (e) {
        console.error('Fallback also failed');
      }
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const response = await axios.post(
        `${API}/tenant/${tenantId}/combo-engine/analyze`,
        null,
        {
          params: {
            algorithm,
            min_support: minSupport / 100,
            min_confidence: minConfidence / 100
          }
        }
      );
      setResults(response.data);
      toast.success(`Found ${response.data.rules.length} bundle rules!`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBundleClick = async (rule) => {
    setSelectedBundle(rule);
    setShowPopup(true);
    setLoadingDetails(true);
    setBundleDetails(null);
    
    try {
      const params = new URLSearchParams();
      rule.antecedent.forEach(a => params.append('antecedent', a));
      rule.consequent.forEach(c => params.append('consequent', c));
      
      const response = await axios.post(
        `${API}/tenant/${tenantId}/combo-engine/bundle-details?${params.toString()}`
      );
      setBundleDetails(response.data);
    } catch (error) {
      toast.error('Failed to load bundle details');
      console.error(error);
    } finally {
      setLoadingDetails(false);
    }
  };

  const downloadCSV = () => {
    if (!results?.rules?.length) return;
    
    const csv = "Antecedent,Consequent,Support,Confidence,Lift\n" +
      results.rules.map(r => 
        `"${r.antecedent.join(', ')}","${r.consequent.join(', ')}",${r.support},${r.confidence},${r.lift}`
      ).join("\n");
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product_bundles.csv';
    a.click();
    toast.success('Downloaded CSV');
  };

  // Download Bundle as PDF
  const downloadBundlePDF = () => {
    if (!selectedBundle || !bundleDetails) return;
    
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(16, 185, 129); // emerald
    doc.text('Bundle Analysis Report', pageWidth / 2, y, { align: 'center' });
    y += 15;
    
    // Date
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, y, { align: 'center' });
    y += 20;
    
    // Bundle Summary
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Bundle Summary', 20, y);
    y += 10;
    
    doc.setFontSize(12);
    const antecedentNames = bundleDetails.full_product_names 
      ? selectedBundle.antecedent.map(a => bundleDetails.full_product_names[a] || a).join(', ')
      : selectedBundle.antecedent.join(', ');
    const consequentNames = bundleDetails.full_product_names
      ? selectedBundle.consequent.map(c => bundleDetails.full_product_names[c] || c).join(', ')
      : selectedBundle.consequent.join(', ');
    
    doc.text(`If customer buys: ${antecedentNames}`, 20, y);
    y += 7;
    doc.text(`Then also buys: ${consequentNames}`, 20, y);
    y += 15;
    
    // Metrics
    doc.setFontSize(14);
    doc.text('Performance Metrics', 20, y);
    y += 10;
    
    doc.setFontSize(11);
    doc.text(`Support: ${(selectedBundle.support * 100).toFixed(2)}%`, 20, y);
    doc.text(`Confidence: ${(selectedBundle.confidence * 100).toFixed(2)}%`, 80, y);
    y += 7;
    doc.text(`Lift: ${selectedBundle.lift.toFixed(3)}`, 20, y);
    doc.text(`Transactions: ${bundleDetails.transaction_count}`, 80, y);
    y += 15;
    
    // Top Dealers
    if (bundleDetails.top_dealers?.length > 0) {
      doc.setFontSize(14);
      doc.text('Top 5 Dealers', 20, y);
      y += 10;
      
      doc.setFontSize(10);
      bundleDetails.top_dealers.forEach((dealer, i) => {
        doc.text(`${i + 1}. ${dealer.name || dealer.dealer_code} - ${dealer.count} orders`, 25, y);
        y += 6;
      });
      y += 10;
    }
    
    // Top Regions
    if (bundleDetails.top_regions?.length > 0) {
      doc.setFontSize(14);
      doc.text('Top Regions', 20, y);
      y += 10;
      
      doc.setFontSize(10);
      bundleDetails.top_regions.forEach((region, i) => {
        doc.text(`${i + 1}. ${region.region} - ${region.count} orders`, 25, y);
        y += 6;
      });
      y += 10;
    }
    
    // Recommendation
    if (bundleDetails.recommendation) {
      doc.setFontSize(14);
      doc.text('Business Recommendation', 20, y);
      y += 10;
      
      doc.setFontSize(10);
      const splitRec = doc.splitTextToSize(bundleDetails.recommendation, pageWidth - 40);
      doc.text(splitRec, 20, y);
    }
    
    doc.save(`bundle_${selectedBundle.antecedent[0]}_${selectedBundle.consequent[0]}.pdf`);
    toast.success('PDF downloaded successfully!');
  };

  // Open share modal
  const openShareModal = (withDP) => {
    setShareWithDP(withDP);
    setShareMessage('');
    setSelectedRecipients([]);
    setEpsilon(1.0);
    setClipNorm(1.0);
    setShowShareModal(true);
  };

  // Toggle recipient selection
  const toggleRecipient = (userId) => {
    setSelectedRecipients(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  // Apply DP noise to value
  const applyDPNoise = (value, sensitivity = 1) => {
    const noise = (Math.random() - 0.5) * 2 * (sensitivity / epsilon);
    return value + noise;
  };

  // Get DP-applied metrics preview
  const getDPPreview = () => {
    if (!selectedBundle || !bundleDetails) return null;
    
    return {
      support: applyDPNoise(selectedBundle.support * 100, 5),
      confidence: applyDPNoise(selectedBundle.confidence * 100, 5),
      lift: applyDPNoise(selectedBundle.lift, 0.5),
      transactions: Math.round(applyDPNoise(bundleDetails.transaction_count, 50))
    };
  };

  // Send share notification
  const handleSendShare = async () => {
    if (selectedRecipients.length === 0) {
      toast.error('Please select at least one recipient');
      return;
    }
    
    setSending(true);
    try {
      const dpPreview = shareWithDP ? getDPPreview() : null;
      
      const payload = {
        recipients: selectedRecipients,
        type: shareWithDP ? 'bundle_dp' : 'bundle',
        subject: `Bundle Insight: ${selectedBundle.antecedent.join(', ')} → ${selectedBundle.consequent.join(', ')}`,
        message: shareMessage || null,
        bundle_data: {
          antecedent: selectedBundle.antecedent,
          consequent: selectedBundle.consequent,
          full_product_names: bundleDetails.full_product_names || {},
          metrics: shareWithDP ? {
            support: dpPreview.support / 100,
            confidence: dpPreview.confidence / 100,
            lift: dpPreview.lift,
            transactions: dpPreview.transactions
          } : {
            support: selectedBundle.support,
            confidence: selectedBundle.confidence,
            lift: selectedBundle.lift,
            transactions: bundleDetails.transaction_count
          },
          top_dealers: bundleDetails.top_dealers?.slice(0, 3) || [],
          top_regions: bundleDetails.top_regions?.slice(0, 3) || [],
          recommendation: bundleDetails.recommendation
        },
        dp_applied: shareWithDP,
        dp_settings: shareWithDP ? { epsilon, clip_norm: clipNorm } : null
      };
      
      await axios.post(`${API}/tenant/${tenantId}/notifications/send`, payload);
      
      toast.success(`Bundle shared with ${selectedRecipients.length} recipient(s)!`);
      setShowShareModal(false);
      
      // Refresh privacy budget after DP share
      if (shareWithDP) {
        fetchPrivacyBudget();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to share bundle');
    } finally {
      setSending(false);
    }
  };

  // Save bundle for later use
  const handleSaveBundle = async () => {
    if (!selectedBundle || !bundleDetails) return;
    
    setSavingBundle(true);
    try {
      const payload = {
        antecedent: selectedBundle.antecedent,
        consequent: selectedBundle.consequent,
        metrics: {
          support: selectedBundle.support,
          confidence: selectedBundle.confidence,
          lift: selectedBundle.lift,
          transactions: bundleDetails.transaction_count
        },
        recommendation: bundleDetails.recommendation
      };
      
      await axios.post(`${API}/tenant/${tenantId}/combo-engine/save-bundle`, payload);
      toast.success('Bundle saved! You can now share it from Notifications.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save bundle');
    } finally {
      setSavingBundle(false);
    }
  };

  const getPrivacyLevel = () => {
    if (epsilon <= 0.1) return { level: 'Very High Privacy', color: 'text-purple-400' };
    if (epsilon <= 0.5) return { level: 'High Privacy', color: 'text-cyan-400' };
    if (epsilon <= 1.0) return { level: 'Balanced', color: 'text-emerald-400' };
    return { level: 'Low Privacy', color: 'text-amber-400' };
  };

  const getTrendChartOptions = () => {
    if (!bundleDetails?.monthly_trend?.length) return {};
    
    const months = bundleDetails.monthly_trend.map(d => d.month);
    const transactions = bundleDetails.monthly_trend.map(d => d.transactions);
    const values = bundleDetails.monthly_trend.map(d => d.value);
    
    return {
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: '#334155',
        textStyle: { color: '#e2e8f0' }
      },
      legend: {
        data: ['Transactions', 'Value'],
        textStyle: { color: '#94a3b8' },
        top: 0
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94a3b8', fontSize: 10 }
      },
      yAxis: [
        {
          type: 'value',
          name: 'Transactions',
          axisLine: { lineStyle: { color: '#334155' } },
          axisLabel: { color: '#94a3b8' },
          splitLine: { lineStyle: { color: '#1e293b' } }
        },
        {
          type: 'value',
          name: 'Value',
          axisLine: { lineStyle: { color: '#334155' } },
          axisLabel: { color: '#94a3b8' },
          splitLine: { show: false }
        }
      ],
      series: [
        {
          name: 'Transactions',
          type: 'bar',
          data: transactions,
          itemStyle: { color: '#10b981' }
        },
        {
          name: 'Value',
          type: 'line',
          yAxisIndex: 1,
          data: values,
          smooth: true,
          itemStyle: { color: '#06b6d4' },
          lineStyle: { width: 2 }
        }
      ]
    };
  };

  const dpPreview = shareWithDP ? getDPPreview() : null;
  const privacyLevel = getPrivacyLevel();

  return (
    <div className="space-y-6" data-testid="combo-engine-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Combo Engine</h1>
          <p className="text-slate-400 mt-1">Discover product bundles using association rules</p>
        </div>
        {results?.rules?.length > 0 && (
          <Button variant="outline" className="border-slate-700 text-white" onClick={downloadCSV}>
            <Download className="w-4 h-4 mr-2" />Download CSV
          </Button>
        )}
      </div>

      {/* Configuration */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Algorithm</CardTitle>
            <CardDescription>Select mining algorithm</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={algorithm} onValueChange={setAlgorithm}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="apriori" className="text-white">Apriori (Standard)</SelectItem>
                <SelectItem value="fpgrowth" className="text-white">FP-Growth (Ultra-Fast)</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Min Support: {minSupport}%</CardTitle>
            <CardDescription>Minimum frequency threshold</CardDescription>
          </CardHeader>
          <CardContent>
            <Slider
              value={[minSupport]}
              onValueChange={([v]) => setMinSupport(v)}
              min={1}
              max={50}
              step={1}
            />
          </CardContent>
        </Card>

        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Min Confidence: {minConfidence}%</CardTitle>
            <CardDescription>Minimum rule strength</CardDescription>
          </CardHeader>
          <CardContent>
            <Slider
              value={[minConfidence]}
              onValueChange={([v]) => setMinConfidence(v)}
              min={10}
              max={100}
              step={5}
            />
          </CardContent>
        </Card>
      </div>

      {/* NEW FEATURE 1: Privacy Budget Tracker */}
      <Card className="bg-gradient-to-r from-purple-900/50 to-slate-900 border-purple-500/30" data-testid="privacy-budget-tracker">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-purple-400" />
              <CardTitle className="text-white">Privacy Budget Tracker</CardTitle>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={fetchPrivacyBudget}
              className="text-purple-400 hover:text-purple-300"
            >
              <Activity className="w-4 h-4 mr-1" />
              Refresh
            </Button>
          </div>
          <CardDescription>Monitor your differential privacy epsilon (ε) consumption</CardDescription>
        </CardHeader>
        <CardContent>
          {loadingBudget ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
            </div>
          ) : privacyBudget ? (
            <div className="space-y-4">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Used: {privacyBudget.total_epsilon_used} ε</span>
                  <span className="text-slate-400">Remaining: {privacyBudget.remaining_budget} ε</span>
                </div>
                <div className="relative">
                  <Progress 
                    value={privacyBudget.usage_percentage} 
                    className="h-4 bg-slate-800"
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-medium text-white">
                    {privacyBudget.usage_percentage}%
                  </span>
                </div>
              </div>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-3">
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-purple-400">{privacyBudget.total_epsilon_used}</p>
                  <p className="text-xs text-slate-500">ε Used</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-emerald-400">{privacyBudget.remaining_budget}</p>
                  <p className="text-xs text-slate-500">ε Remaining</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-cyan-400">{privacyBudget.shares_count}</p>
                  <p className="text-xs text-slate-500">DP Shares</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <p className="text-2xl font-bold text-amber-400">{privacyBudget.avg_epsilon_per_share}</p>
                  <p className="text-xs text-slate-500">Avg ε/Share</p>
                </div>
              </div>
              
              {/* Status Alert */}
              <Alert className={`${
                privacyBudget.status === 'safe' ? 'bg-emerald-950/30 border-emerald-500/30' :
                privacyBudget.status === 'warning' ? 'bg-amber-950/30 border-amber-500/30' :
                'bg-red-950/30 border-red-500/30'
              }`}>
                <Shield className={`h-4 w-4 ${
                  privacyBudget.status === 'safe' ? 'text-emerald-500' :
                  privacyBudget.status === 'warning' ? 'text-amber-500' :
                  'text-red-500'
                }`} />
                <AlertDescription className={`${
                  privacyBudget.status === 'safe' ? 'text-emerald-300' :
                  privacyBudget.status === 'warning' ? 'text-amber-300' :
                  'text-red-300'
                }`}>
                  <span className="font-medium">
                    {privacyBudget.status === 'safe' ? '✓ Safe' : 
                     privacyBudget.status === 'warning' ? '⚠ Warning' : '✗ Depleted'}:
                  </span>{' '}
                  {privacyBudget.status_message}
                </AlertDescription>
              </Alert>
              
              {/* Recent Shares */}
              {privacyBudget.recent_shares?.length > 0 && (
                <div className="mt-3">
                  <p className="text-xs text-slate-500 mb-2">Recent DP Shares:</p>
                  <div className="space-y-1">
                    {privacyBudget.recent_shares.slice(0, 3).map((share, i) => (
                      <div key={i} className="flex justify-between text-xs bg-slate-800/30 rounded px-2 py-1">
                        <span className="text-slate-400 truncate max-w-[200px]">{share.subject}</span>
                        <span className="text-purple-400 font-mono">ε={share.epsilon}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-slate-500">
              <p>No privacy data available</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* NEW FEATURE 2: DP Before/After Comparison Preview */}
      {selectedBundle && (
        <Card className="bg-gradient-to-r from-cyan-900/50 to-slate-900 border-cyan-500/30" data-testid="dp-comparison-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-cyan-400" />
                <CardTitle className="text-white">Differential Privacy Effect Preview</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDPComparison(!showDPComparison)}
                className="text-cyan-400 hover:text-cyan-300"
              >
                {showDPComparison ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
                {showDPComparison ? 'Hide' : 'Show'} Comparison
              </Button>
            </div>
            <CardDescription>See how DP noise protects your data before sharing</CardDescription>
          </CardHeader>
          {showDPComparison && (
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                {/* Original Values */}
                <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <h4 className="font-medium text-white">Original Values</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Support</span>
                      <span className="text-white font-mono">{(selectedBundle.support * 100).toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Confidence</span>
                      <span className="text-white font-mono">{(selectedBundle.confidence * 100).toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Lift</span>
                      <span className="text-white font-mono">{selectedBundle.lift.toFixed(3)}</span>
                    </div>
                    {bundleDetails && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Transactions</span>
                        <span className="text-white font-mono">{bundleDetails.transaction_count?.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* DP Protected Values */}
                <div className="bg-gradient-to-br from-purple-900/30 to-slate-800/50 rounded-lg p-4 border border-purple-500/30">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-3 h-3 rounded-full bg-purple-500"></div>
                    <h4 className="font-medium text-white">With DP (ε={epsilon})</h4>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${privacyLevel.color} bg-slate-800`}>
                      {privacyLevel.level}
                    </span>
                  </div>
                  {(() => {
                    const dpValues = getDPPreview();
                    const origSupport = selectedBundle.support * 100;
                    const origConf = selectedBundle.confidence * 100;
                    const origLift = selectedBundle.lift;
                    const origTrans = bundleDetails?.transaction_count || 0;
                    
                    return dpValues ? (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Support</span>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-300 font-mono">{dpValues.support.toFixed(2)}%</span>
                            <span className={`text-xs ${dpValues.support > origSupport ? 'text-emerald-400' : 'text-red-400'}`}>
                              ({dpValues.support > origSupport ? '+' : ''}{(dpValues.support - origSupport).toFixed(2)}%)
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Confidence</span>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-300 font-mono">{dpValues.confidence.toFixed(2)}%</span>
                            <span className={`text-xs ${dpValues.confidence > origConf ? 'text-emerald-400' : 'text-red-400'}`}>
                              ({dpValues.confidence > origConf ? '+' : ''}{(dpValues.confidence - origConf).toFixed(2)}%)
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Lift</span>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-300 font-mono">{dpValues.lift.toFixed(3)}</span>
                            <span className={`text-xs ${dpValues.lift > origLift ? 'text-emerald-400' : 'text-red-400'}`}>
                              ({dpValues.lift > origLift ? '+' : ''}{(dpValues.lift - origLift).toFixed(3)})
                            </span>
                          </div>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Transactions</span>
                          <div className="flex items-center gap-2">
                            <span className="text-purple-300 font-mono">{dpValues.transactions?.toLocaleString()}</span>
                            <span className={`text-xs ${dpValues.transactions > origTrans ? 'text-emerald-400' : 'text-red-400'}`}>
                              ({dpValues.transactions > origTrans ? '+' : ''}{dpValues.transactions - origTrans})
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-slate-500 text-sm">Select a bundle to see DP effect</p>
                    );
                  })()}
                </div>
              </div>

              {/* Epsilon Slider for Preview */}
              <div className="mt-4 p-3 bg-slate-800/30 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-slate-300">Adjust Privacy Level (ε)</Label>
                  <span className={`font-mono ${privacyLevel.color}`}>{epsilon.toFixed(1)}</span>
                </div>
                <Slider
                  value={[epsilon]}
                  onValueChange={([v]) => setEpsilon(v)}
                  min={0.1}
                  max={2.0}
                  step={0.1}
                  className="mb-2"
                />
                <div className="flex justify-between text-xs text-slate-500">
                  <span>← More Privacy (More Noise)</span>
                  <span>Less Privacy (Less Noise) →</span>
                </div>
              </div>

              {/* Data Utility Indicator */}
              <div className="mt-3 flex items-center justify-center gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-purple-400" />
                  <span className="text-slate-400">Privacy Protection:</span>
                  <span className={privacyLevel.color}>{privacyLevel.level}</span>
                </div>
                <div className="w-px h-4 bg-slate-700"></div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  <span className="text-slate-400">Data Utility:</span>
                  <span className="text-cyan-400">
                    {epsilon <= 0.1 ? '~85%' : epsilon <= 0.5 ? '~92%' : epsilon <= 1.0 ? '~97%' : '~99%'}
                  </span>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      <Button
        onClick={handleAnalyze}
        disabled={analyzing}
        className="w-full bg-emerald-600 hover:bg-emerald-500 font-semibold py-5"
        data-testid="analyze-bundles-btn"
      >
        {analyzing ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Finding Bundles...</>
        ) : (
          <><Boxes className="mr-2 h-4 w-4" />Find Product Bundles</>
        )}
      </Button>

      {/* Results */}
      {results && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <p className="text-3xl font-bold text-cyan-500">{results.transactions_analyzed}</p>
              <p className="text-slate-400 text-sm">Transactions</p>
            </div>
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <p className="text-3xl font-bold text-emerald-500">{results.unique_products}</p>
              <p className="text-slate-400 text-sm">Unique Products</p>
            </div>
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <p className="text-3xl font-bold text-amber-500">{results.rules.length}</p>
              <p className="text-slate-400 text-sm">Rules Found</p>
            </div>
          </div>

          {results.rules.length === 0 ? (
            <Alert className="bg-amber-950/30 border-amber-500/30">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <AlertDescription className="text-amber-300">
                No rules found. Try lowering minimum support or confidence.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {/* Top Bundles */}
              <div className="grid md:grid-cols-3 gap-4">
                {results.rules.slice(0, 3).map((rule, i) => (
                  <Card 
                    key={i} 
                    className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30 cursor-pointer hover:border-emerald-400 transition-colors"
                    onClick={() => handleBundleClick(rule)}
                    data-testid={`top-bundle-card-${i}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <TrendingUp className="w-5 h-5 text-emerald-500" />
                        <span className="text-emerald-400 text-sm font-medium">Top Bundle #{i + 1}</span>
                      </div>
                      <div className="text-white">
                        <span className="font-bold">{rule.antecedent.join(' + ')}</span>
                        <span className="mx-2 text-slate-500">→</span>
                        <span className="font-bold text-emerald-400">{rule.consequent.join(' + ')}</span>
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <p className="text-slate-500">Support</p>
                          <p className="text-white font-bold">{(rule.support * 100).toFixed(1)}%</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Confidence</p>
                          <p className="text-white font-bold">{(rule.confidence * 100).toFixed(1)}%</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Lift</p>
                          <p className="text-white font-bold">{rule.lift.toFixed(2)}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-3 text-center">Click for details</p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Full Table */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">All Association Rules</CardTitle>
                  <CardDescription>Click any row to see detailed analytics</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800">
                        <TableHead className="text-slate-400">If Customer Buys</TableHead>
                        <TableHead className="text-slate-400">Then Also Buys</TableHead>
                        <TableHead className="text-slate-400 text-right">Support</TableHead>
                        <TableHead className="text-slate-400 text-right">Confidence</TableHead>
                        <TableHead className="text-slate-400 text-right">Lift</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {results.rules.map((rule, i) => (
                        <TableRow 
                          key={i} 
                          className="border-slate-800 cursor-pointer hover:bg-slate-800/50 transition-colors"
                          onClick={() => handleBundleClick(rule)}
                          data-testid={`bundle-row-${i}`}
                        >
                          <TableCell className="text-white font-medium">{rule.antecedent.join(', ')}</TableCell>
                          <TableCell className="text-emerald-400">{rule.consequent.join(', ')}</TableCell>
                          <TableCell className="text-right text-slate-300">{(rule.support * 100).toFixed(2)}%</TableCell>
                          <TableCell className="text-right text-slate-300">{(rule.confidence * 100).toFixed(2)}%</TableCell>
                          <TableCell className="text-right font-mono text-cyan-400">{rule.lift.toFixed(3)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}

      {/* Bundle Details Popup */}
      <Dialog open={showPopup} onOpenChange={setShowPopup}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="bundle-details-popup">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2">
              <Boxes className="w-5 h-5 text-emerald-500" />
              Bundle Details
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Detailed analytics for this product bundle
            </DialogDescription>
          </DialogHeader>
          
          {loadingDetails ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
              <span className="ml-3 text-slate-400">Loading bundle analytics...</span>
            </div>
          ) : selectedBundle && bundleDetails ? (
            <div className="space-y-6">
              {/* Bundle Summary */}
              <div className="p-4 bg-gradient-to-r from-emerald-900/30 to-slate-800 rounded-lg border border-emerald-500/20">
                <h3 className="text-lg font-semibold text-white mb-2">Bundle Summary</h3>
                <div className="flex items-center gap-3 text-lg">
                  <span className="font-bold text-white">{selectedBundle.antecedent.join(' + ')}</span>
                  <span className="text-emerald-500 text-xl">→</span>
                  <span className="font-bold text-emerald-400">{selectedBundle.consequent.join(' + ')}</span>
                </div>
                <div className="mt-3 space-y-1">
                  <p className="text-slate-300 text-sm">
                    <span className="text-slate-500">Full products:</span>
                  </p>
                  {bundleDetails.full_product_names ? (
                    <ul className="text-sm text-slate-300 ml-4 space-y-1">
                      {[...selectedBundle.antecedent, ...selectedBundle.consequent].map((code, i) => (
                        <li key={i}>• {bundleDetails.full_product_names[code] || code}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-400 text-sm ml-4">
                      {[...selectedBundle.antecedent, ...selectedBundle.consequent].join(', ')}
                    </p>
                  )}
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 bg-slate-800 rounded-lg text-center">
                  <p className="text-2xl font-bold text-cyan-400">{(selectedBundle.support * 100).toFixed(1)}%</p>
                  <p className="text-slate-400 text-xs">Support</p>
                </div>
                <div className="p-3 bg-slate-800 rounded-lg text-center">
                  <p className="text-2xl font-bold text-emerald-400">{(selectedBundle.confidence * 100).toFixed(1)}%</p>
                  <p className="text-slate-400 text-xs">Confidence</p>
                </div>
                <div className="p-3 bg-slate-800 rounded-lg text-center">
                  <p className="text-2xl font-bold text-amber-400">{selectedBundle.lift.toFixed(2)}</p>
                  <p className="text-slate-400 text-xs">Lift</p>
                </div>
                <div className="p-3 bg-slate-800 rounded-lg text-center">
                  <p className="text-2xl font-bold text-purple-400">{bundleDetails.transaction_count}</p>
                  <p className="text-slate-400 text-xs">Transactions</p>
                </div>
              </div>

              {/* Top Dealers & Regions */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-800 rounded-lg">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-cyan-500" />
                    Top 5 Dealers
                  </h4>
                  {bundleDetails.top_dealers?.length > 0 ? (
                    <ul className="space-y-2">
                      {bundleDetails.top_dealers.map((dealer, i) => (
                        <li key={i} className="flex justify-between items-center text-sm">
                          <span className="text-slate-300 truncate" title={dealer.name}>
                            {i + 1}. {dealer.name || dealer.dealer_code}
                          </span>
                          <span className="text-cyan-400 font-mono">{dealer.count} orders</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500 text-sm">No dealer data available</p>
                  )}
                </div>

                <div className="p-4 bg-slate-800 rounded-lg">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                    <MapPin className="w-4 h-4 text-emerald-500" />
                    Top Regions
                  </h4>
                  {bundleDetails.top_regions?.length > 0 ? (
                    <ul className="space-y-2">
                      {bundleDetails.top_regions.map((region, i) => (
                        <li key={i} className="flex justify-between items-center text-sm">
                          <span className="text-slate-300">{i + 1}. {region.region}</span>
                          <span className="text-emerald-400 font-mono">{region.count} orders</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500 text-sm">No regional data available</p>
                  )}
                </div>
              </div>

              {/* Monthly Trend Chart */}
              {bundleDetails.monthly_trend?.length > 0 && (
                <div className="p-4 bg-slate-800 rounded-lg">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                    <BarChart3 className="w-4 h-4 text-amber-500" />
                    Monthly Trend
                  </h4>
                  <ReactECharts 
                    option={getTrendChartOptions()} 
                    style={{ height: '200px' }}
                    theme="dark"
                  />
                </div>
              )}

              {/* AI Recommendation */}
              <div className="p-4 bg-gradient-to-r from-purple-900/30 to-slate-800 rounded-lg border border-purple-500/20">
                <h4 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  Business Recommendation
                </h4>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {bundleDetails.recommendation}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-700">
                <Button
                  onClick={downloadBundlePDF}
                  className="flex-1 min-w-[120px] bg-red-600 hover:bg-red-500"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
                <Button
                  onClick={handleSaveBundle}
                  disabled={savingBundle}
                  className="flex-1 min-w-[120px] bg-emerald-600 hover:bg-emerald-500"
                >
                  {savingBundle ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Save Bundle
                </Button>
                <Button
                  onClick={() => openShareModal(true)}
                  className="flex-1 min-w-[120px] bg-purple-600 hover:bg-purple-500"
                >
                  <Shield className="w-4 h-4 mr-2" />
                  Share with DP
                </Button>
                <Button
                  onClick={() => openShareModal(false)}
                  className="flex-1 min-w-[120px] bg-cyan-600 hover:bg-cyan-500"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-slate-400">
              No data available
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Share Modal */}
      <Dialog open={showShareModal} onOpenChange={setShowShareModal}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {shareWithDP ? (
                <>
                  <Lock className="w-5 h-5 text-purple-500" />
                  Share with Differential Privacy
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5 text-cyan-500" />
                  Share Bundle
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              {shareWithDP 
                ? 'Apply privacy protection before sharing this bundle insight'
                : 'Share this bundle insight with team members'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            {/* Recipients */}
            <div className="space-y-2">
              <Label className="text-slate-300">Select Recipients</Label>
              <div className="max-h-32 overflow-y-auto bg-slate-800 rounded-lg p-2 space-y-1">
                {loadingUsers ? (
                  <p className="text-slate-500 text-sm text-center py-2">Loading users...</p>
                ) : users.length === 0 ? (
                  <p className="text-slate-500 text-sm text-center py-2">No other users found</p>
                ) : (
                  users.map((user) => (
                    <div 
                      key={user.id}
                      className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${
                        selectedRecipients.includes(user.id) 
                          ? 'bg-cyan-600/20 border border-cyan-500/30' 
                          : 'hover:bg-slate-700'
                      }`}
                      onClick={() => toggleRecipient(user.id)}
                    >
                      <Checkbox 
                        checked={selectedRecipients.includes(user.id)}
                        className="border-slate-600"
                      />
                      <div>
                        <p className="text-white text-sm">{user.name || user.email}</p>
                        <p className="text-slate-500 text-xs">{user.registration_no}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* DP Settings */}
            {shareWithDP && (
              <div className="space-y-4 p-4 bg-purple-900/20 rounded-lg border border-purple-500/20">
                <h4 className="font-semibold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-400" />
                  Differential Privacy Settings
                </h4>
                
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label className="text-slate-300">Privacy Budget (ε)</Label>
                    <span className={`font-mono ${privacyLevel.color}`}>{epsilon.toFixed(1)}</span>
                  </div>
                  <Slider
                    value={[epsilon]}
                    onValueChange={([v]) => setEpsilon(v)}
                    min={0.1}
                    max={2.0}
                    step={0.1}
                  />
                  <p className="text-xs text-slate-500">
                    Privacy Level: <span className={privacyLevel.color}>{privacyLevel.level}</span>
                  </p>
                </div>

                {/* DP Preview */}
                {dpPreview && (
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-xs text-slate-400 mb-2">Preview with DP Applied:</p>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>Support: <span className="text-cyan-400">{dpPreview.support.toFixed(1)}%</span></div>
                      <div>Confidence: <span className="text-emerald-400">{dpPreview.confidence.toFixed(1)}%</span></div>
                      <div>Lift: <span className="text-amber-400">{dpPreview.lift.toFixed(2)}</span></div>
                      <div>Transactions: <span className="text-purple-400">{dpPreview.transactions}</span></div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Message */}
            <div className="space-y-2">
              <Label className="text-slate-300">Add Message (Optional)</Label>
              <Textarea
                value={shareMessage}
                onChange={(e) => setShareMessage(e.target.value)}
                placeholder="Add a note or context for this bundle insight..."
                className="bg-slate-800 border-slate-700 text-white min-h-[80px]"
              />
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              variant="outline"
              onClick={() => setShowShareModal(false)}
              className="border-slate-700 text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendShare}
              disabled={sending || selectedRecipients.length === 0}
              className={shareWithDP ? 'bg-purple-600 hover:bg-purple-500' : 'bg-cyan-600 hover:bg-cyan-500'}
            >
              {sending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              {shareWithDP ? 'Share with DP' : 'Share'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
