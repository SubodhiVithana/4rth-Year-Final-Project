/**
 * =============================================================================
 * EXPERIMENTS PAGE - ML EXPERIMENT TRACKING FOR RESEARCH
 * =============================================================================
 * 
 * Purpose: Track, compare, and export machine learning experiments
 * 
 * Features:
 *   - Create experiments with configurable hyperparameters
 *   - Run experiments and track metrics (MAE, MAPE, RMSE, R2)
 *   - Compare multiple experiments with visualization
 *   - Export results to CSV/JSON for research papers
 * 
 * Supported Models:
 *   - Prophet: Facebook's time series forecasting
 *   - ARIMA: Auto-regressive Integrated Moving Average
 *   - Exponential Smoothing: Holt-Winters method
 *   - XGBoost: Gradient Boosting for time series
 *   - RandomForest: Ensemble tree-based forecasting
 *   - LSTM: Neural network (simplified simulation)
 * 
 * API Endpoints Used:
 *   POST /api/tenant/{id}/experiments/create - Create new experiment
 *   POST /api/tenant/{id}/experiments/{exp_id}/run - Execute experiment
 *   GET  /api/tenant/{id}/experiments - List all experiments
 *   GET  /api/tenant/{id}/experiments/compare - Compare experiments
 *   GET  /api/tenant/{id}/experiments/export - Export to CSV/JSON
 * 
 * =============================================================================
 */

import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Progress } from '../../components/ui/progress';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Slider } from '../../components/ui/slider';
import { Switch } from '../../components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Checkbox } from '../../components/ui/checkbox';
import { 
  FlaskConical, Play, Pause, CheckCircle, XCircle, Clock, TrendingUp,
  Download, BarChart3, GitCompare, Plus, Loader2, Trash2, Eye,
  Brain, LineChart, Layers, Zap
} from 'lucide-react';
import { toast } from 'sonner';
import ReactECharts from 'echarts-for-react';

// API Base URL from environment
const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

/**
 * MODEL_CONFIGS
 * 
 * Configuration object defining available ML models and their hyperparameters.
 * Each model includes:
 *   - icon: Lucide React icon component
 *   - color: Tailwind color class
 *   - params: Array of hyperparameter definitions
 * 
 * Parameter types:
 *   - boolean: Toggle switch (e.g., seasonality flags)
 *   - slider: Numeric slider with min/max/step
 *   - select: Dropdown with predefined options
 */
const MODEL_CONFIGS = {
  // Prophet: Facebook's forecasting model, excellent for seasonal data
  Prophet: {
    icon: Brain,
    color: 'cyan',
    params: [
      { name: 'yearly_seasonality', type: 'boolean', default: true, label: 'Yearly Seasonality' },
      { name: 'weekly_seasonality', type: 'boolean', default: false, label: 'Weekly Seasonality' },
      { name: 'seasonality_mode', type: 'select', default: 'additive', options: ['additive', 'multiplicative'], label: 'Seasonality Mode' },
      { name: 'changepoint_prior_scale', type: 'slider', default: 0.05, min: 0.01, max: 0.5, step: 0.01, label: 'Changepoint Scale' }
    ]
  },
  // ARIMA: Classical statistical model for time series
  ARIMA: {
    icon: BarChart3,
    color: 'emerald',
    params: [
      { name: 'p', type: 'slider', default: 1, min: 0, max: 5, step: 1, label: 'AR Order (p)' },
      { name: 'd', type: 'slider', default: 1, min: 0, max: 2, step: 1, label: 'Differencing (d)' },
      { name: 'q', type: 'slider', default: 1, min: 0, max: 5, step: 1, label: 'MA Order (q)' }
    ]
  },
  // Exponential Smoothing: Holt-Winters method
  ExponentialSmoothing: {
    icon: TrendingUp,
    color: 'amber',
    params: [
      { name: 'trend', type: 'select', default: 'add', options: ['add', 'mul', 'none'], label: 'Trend' },
      { name: 'seasonal', type: 'select', default: 'add', options: ['add', 'mul', 'none'], label: 'Seasonal' },
      { name: 'seasonal_periods', type: 'slider', default: 12, min: 4, max: 24, step: 1, label: 'Seasonal Periods' }
    ]
  },
  XGBoost: {
    icon: Zap,
    color: 'purple',
    params: [
      { name: 'n_estimators', type: 'slider', default: 100, min: 10, max: 500, step: 10, label: 'N Estimators' },
      { name: 'max_depth', type: 'slider', default: 3, min: 1, max: 10, step: 1, label: 'Max Depth' },
      { name: 'learning_rate', type: 'slider', default: 0.1, min: 0.01, max: 1, step: 0.01, label: 'Learning Rate' }
    ]
  },
  RandomForest: {
    icon: Layers,
    color: 'green',
    params: [
      { name: 'n_estimators', type: 'slider', default: 100, min: 10, max: 500, step: 10, label: 'N Estimators' },
      { name: 'max_depth', type: 'slider', default: 10, min: 1, max: 30, step: 1, label: 'Max Depth' },
      { name: 'min_samples_split', type: 'slider', default: 2, min: 2, max: 20, step: 1, label: 'Min Samples Split' }
    ]
  },
  LSTM: {
    icon: LineChart,
    color: 'pink',
    params: [
      { name: 'hidden_units', type: 'slider', default: 50, min: 10, max: 200, step: 10, label: 'Hidden Units' },
      { name: 'epochs', type: 'slider', default: 100, min: 10, max: 500, step: 10, label: 'Epochs' }
    ]
  }
};

export default function Experiments() {
  const { tenantId } = useParams();
  const [experiments, setExperiments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedExperiments, setSelectedExperiments] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [runningExperiment, setRunningExperiment] = useState(null);
  
  // New experiment form
  const [newExperiment, setNewExperiment] = useState({
    name: '',
    description: '',
    model_name: 'Prophet',
    forecast_periods: 6,
    hyperparameters: {},
    tags: []
  });

  useEffect(() => {
    fetchExperiments();
  }, [tenantId]);

  const fetchExperiments = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/experiments`);
      setExperiments(response.data.experiments);
    } catch (error) {
      console.error('Failed to fetch experiments');
    } finally {
      setLoading(false);
    }
  };

  const createExperiment = async () => {
    if (!newExperiment.name) {
      toast.error('Please enter experiment name');
      return;
    }

    try {
      const config = MODEL_CONFIGS[newExperiment.model_name];
      const hyperparams = {};
      config.params.forEach(p => {
        hyperparams[p.name] = newExperiment.hyperparameters[p.name] ?? p.default;
      });

      const response = await axios.post(`${API}/tenant/${tenantId}/experiments/create`, {
        ...newExperiment,
        hyperparameters: hyperparams
      });

      toast.success('Experiment created!');
      setShowCreateDialog(false);
      setNewExperiment({
        name: '',
        description: '',
        model_name: 'Prophet',
        forecast_periods: 6,
        hyperparameters: {},
        tags: []
      });
      fetchExperiments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create experiment');
    }
  };

  const runExperiment = async (experimentId) => {
    setRunningExperiment(experimentId);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/experiments/${experimentId}/run`);
      toast.success(`Run completed! MAE: ${response.data.metrics.mae}`);
      fetchExperiments();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Run failed');
    } finally {
      setRunningExperiment(null);
    }
  };

  const compareExperiments = async () => {
    if (selectedExperiments.length < 2) {
      toast.error('Select at least 2 experiments to compare');
      return;
    }

    try {
      const response = await axios.get(
        `${API}/tenant/${tenantId}/experiments/compare?experiment_ids=${selectedExperiments.join(',')}`
      );
      setComparison(response.data.comparison);
    } catch (error) {
      toast.error('Comparison failed');
    }
  };

  const exportExperiments = async (format) => {
    try {
      if (format === 'csv') {
        window.location.href = `${API}/tenant/${tenantId}/experiments/export?format=csv`;
      } else {
        const response = await axios.get(`${API}/tenant/${tenantId}/experiments/export?format=json`);
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'experiments.json';
        a.click();
      }
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const toggleExperimentSelection = (id) => {
    setSelectedExperiments(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const getStatusBadge = (status) => {
    const styles = {
      created: 'bg-slate-500',
      completed: 'bg-emerald-500',
      failed: 'bg-red-500',
      running: 'bg-cyan-500'
    };
    return <Badge className={`${styles[status] || 'bg-slate-500'} text-white`}>{status}</Badge>;
  };

  // Comparison chart
  const getComparisonChart = () => {
    if (!comparison) return null;

    return {
      tooltip: { trigger: 'axis' },
      legend: { data: comparison.map(c => c.name), textStyle: { color: '#94a3b8' } },
      xAxis: { type: 'category', data: ['MAE', 'MAPE', 'RMSE'], axisLabel: { color: '#94a3b8' } },
      yAxis: { type: 'value', axisLabel: { color: '#94a3b8' } },
      series: comparison.map(c => ({
        name: c.name,
        type: 'bar',
        data: [
          c.best_run?.metrics?.mae || 0,
          c.best_run?.metrics?.mape || 0,
          c.best_run?.metrics?.rmse || 0
        ]
      }))
    };
  };

  // Hyperparameter input renderer
  const renderParamInput = (param) => {
    const value = newExperiment.hyperparameters[param.name] ?? param.default;
    const updateParam = (val) => {
      setNewExperiment(prev => ({
        ...prev,
        hyperparameters: { ...prev.hyperparameters, [param.name]: val }
      }));
    };

    if (param.type === 'boolean') {
      return (
        <div className="flex items-center justify-between">
          <Label className="text-slate-300">{param.label}</Label>
          <Switch checked={value} onCheckedChange={updateParam} />
        </div>
      );
    }

    if (param.type === 'select') {
      return (
        <div className="space-y-1">
          <Label className="text-slate-300">{param.label}</Label>
          <Select value={value} onValueChange={updateParam}>
            <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              {param.options.map(opt => (
                <SelectItem key={opt} value={opt} className="text-white">{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );
    }

    if (param.type === 'slider') {
      return (
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label className="text-slate-300">{param.label}</Label>
            <span className="text-cyan-400 font-mono text-sm">{value}</span>
          </div>
          <Slider
            value={[value]}
            onValueChange={([v]) => updateParam(v)}
            min={param.min}
            max={param.max}
            step={param.step}
          />
        </div>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="experiments-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Experiment Lab</h1>
          <p className="text-slate-400 mt-1">Track, compare, and export ML experiments for research</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            className="border-slate-700 text-white"
            onClick={() => exportExperiments('csv')}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button className="bg-cyan-600 hover:bg-cyan-500">
                <Plus className="w-4 h-4 mr-2" />
                New Experiment
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800 max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-white">Create New Experiment</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-6 py-4">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-slate-300">Experiment Name</Label>
                    <Input
                      value={newExperiment.name}
                      onChange={(e) => setNewExperiment(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Prophet with high changepoint"
                      className="bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-300">Forecast Periods</Label>
                    <Input
                      type="number"
                      value={newExperiment.forecast_periods}
                      onChange={(e) => setNewExperiment(prev => ({ ...prev, forecast_periods: parseInt(e.target.value) }))}
                      min={1}
                      max={24}
                      className="bg-slate-800 border-slate-700 text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-slate-300">Description</Label>
                  <Input
                    value={newExperiment.description}
                    onChange={(e) => setNewExperiment(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Optional description for your research notes..."
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>

                {/* Model Selection */}
                <div className="space-y-2">
                  <Label className="text-slate-300">Model</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(MODEL_CONFIGS).map(([name, config]) => {
                      const Icon = config.icon;
                      return (
                        <button
                          key={name}
                          onClick={() => setNewExperiment(prev => ({ 
                            ...prev, 
                            model_name: name,
                            hyperparameters: {}
                          }))}
                          className={`p-3 rounded-lg border transition-all text-left ${
                            newExperiment.model_name === name
                              ? `border-${config.color}-500 bg-${config.color}-500/20`
                              : 'border-slate-700 hover:border-slate-600'
                          }`}
                        >
                          <Icon className={`w-5 h-5 text-${config.color}-500 mb-1`} />
                          <p className="text-white font-medium text-sm">{name}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hyperparameters */}
                <div className="space-y-4 p-4 bg-slate-800 rounded-lg">
                  <h4 className="text-white font-medium">Hyperparameters</h4>
                  {MODEL_CONFIGS[newExperiment.model_name]?.params.map(param => (
                    <div key={param.name}>
                      {renderParamInput(param)}
                    </div>
                  ))}
                </div>

                <Button onClick={createExperiment} className="w-full bg-cyan-600 hover:bg-cyan-500">
                  <FlaskConical className="w-4 h-4 mr-2" />
                  Create Experiment
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="list" className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="list" className="data-[state=active]:bg-cyan-600">
            <FlaskConical className="w-4 h-4 mr-2" />
            All Experiments
          </TabsTrigger>
          <TabsTrigger value="compare" className="data-[state=active]:bg-cyan-600">
            <GitCompare className="w-4 h-4 mr-2" />
            Compare
          </TabsTrigger>
        </TabsList>

        {/* EXPERIMENTS LIST */}
        <TabsContent value="list">
          {experiments.length === 0 ? (
            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="py-12 text-center">
                <FlaskConical className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-400">No experiments yet. Create your first experiment!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {experiments.map((exp) => {
                const config = MODEL_CONFIGS[exp.model_name];
                const Icon = config?.icon || FlaskConical;
                const bestRun = exp.runs?.reduce((best, run) => {
                  if (run.status === 'completed' && (!best || run.metrics?.mae < best.metrics?.mae)) {
                    return run;
                  }
                  return best;
                }, null);

                return (
                  <Card key={exp.id} className="bg-slate-900 border-slate-800">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={selectedExperiments.includes(exp.id)}
                            onCheckedChange={() => toggleExperimentSelection(exp.id)}
                          />
                          <Icon className={`w-5 h-5 text-${config?.color || 'slate'}-500`} />
                        </div>
                        {getStatusBadge(exp.status)}
                      </div>
                      <CardTitle className="text-white text-lg mt-2">{exp.name}</CardTitle>
                      <CardDescription>{exp.model_name} • {exp.runs?.length || 0} runs</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {/* Best metrics */}
                      {bestRun && (
                        <div className="grid grid-cols-3 gap-2 mb-4">
                          <div className="p-2 bg-slate-800 rounded text-center">
                            <p className="text-slate-500 text-xs">MAE</p>
                            <p className="text-white font-mono">{bestRun.metrics.mae}</p>
                          </div>
                          <div className="p-2 bg-slate-800 rounded text-center">
                            <p className="text-slate-500 text-xs">MAPE</p>
                            <p className="text-white font-mono">{bestRun.metrics.mape}%</p>
                          </div>
                          <div className="p-2 bg-slate-800 rounded text-center">
                            <p className="text-slate-500 text-xs">RMSE</p>
                            <p className="text-white font-mono">{bestRun.metrics.rmse || '-'}</p>
                          </div>
                        </div>
                      )}

                      {/* Hyperparameters preview */}
                      <div className="flex flex-wrap gap-1 mb-4">
                        {Object.entries(exp.hyperparameters || {}).slice(0, 3).map(([k, v]) => (
                          <span key={k} className="px-2 py-0.5 bg-slate-800 text-slate-400 text-xs rounded">
                            {k}: {String(v)}
                          </span>
                        ))}
                      </div>

                      <Button
                        onClick={() => runExperiment(exp.id)}
                        disabled={runningExperiment === exp.id}
                        className="w-full bg-emerald-600 hover:bg-emerald-500"
                        data-testid={`run-exp-${exp.id}`}
                      >
                        {runningExperiment === exp.id ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Running...</>
                        ) : (
                          <><Play className="w-4 h-4 mr-2" />Run Experiment</>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* COMPARISON TAB */}
        <TabsContent value="compare">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Compare Experiments</CardTitle>
              <CardDescription>
                Select experiments from the list and compare their performance
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedExperiments.length < 2 ? (
                <Alert className="bg-amber-950/30 border-amber-500/30">
                  <AlertDescription className="text-amber-300">
                    Select at least 2 experiments from the "All Experiments" tab to compare them.
                    Currently selected: {selectedExperiments.length}
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <p className="text-slate-400">
                      Comparing {selectedExperiments.length} experiments
                    </p>
                    <Button onClick={compareExperiments} className="bg-cyan-600 hover:bg-cyan-500">
                      <GitCompare className="w-4 h-4 mr-2" />
                      Generate Comparison
                    </Button>
                  </div>

                  {comparison && (
                    <>
                      {/* Comparison Chart */}
                      <div className="bg-slate-800 rounded-lg p-4">
                        <ReactECharts 
                          option={getComparisonChart()} 
                          style={{ height: 300 }}
                          theme="dark"
                        />
                      </div>

                      {/* Comparison Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-slate-700">
                              <th className="text-left p-3 text-slate-400">Rank</th>
                              <th className="text-left p-3 text-slate-400">Experiment</th>
                              <th className="text-left p-3 text-slate-400">Model</th>
                              <th className="text-right p-3 text-slate-400">MAE</th>
                              <th className="text-right p-3 text-slate-400">MAPE</th>
                              <th className="text-right p-3 text-slate-400">RMSE</th>
                              <th className="text-right p-3 text-slate-400">Runs</th>
                            </tr>
                          </thead>
                          <tbody>
                            {comparison.map((c, i) => (
                              <tr key={c.experiment_id} className={`border-b border-slate-700/50 ${i === 0 ? 'bg-emerald-950/20' : ''}`}>
                                <td className="p-3">
                                  {i === 0 ? (
                                    <Badge className="bg-emerald-500">Best</Badge>
                                  ) : (
                                    <span className="text-slate-500">#{i + 1}</span>
                                  )}
                                </td>
                                <td className="p-3 text-white font-medium">{c.name}</td>
                                <td className="p-3 text-slate-400">{c.model}</td>
                                <td className="p-3 text-right font-mono text-cyan-400">
                                  {c.best_run?.metrics?.mae || '-'}
                                </td>
                                <td className="p-3 text-right font-mono text-white">
                                  {c.best_run?.metrics?.mape ? `${c.best_run.metrics.mape}%` : '-'}
                                </td>
                                <td className="p-3 text-right font-mono text-white">
                                  {c.best_run?.metrics?.rmse || '-'}
                                </td>
                                <td className="p-3 text-right text-slate-400">{c.total_runs}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Winner Summary */}
                      {comparison[0] && (
                        <Alert className="bg-emerald-950/30 border-emerald-500/30">
                          <CheckCircle className="h-4 w-4 text-emerald-500" />
                          <AlertDescription className="text-emerald-300">
                            <strong>{comparison[0].name}</strong> ({comparison[0].model}) achieves the best MAE of{' '}
                            <strong>{comparison[0].best_run?.metrics?.mae}</strong>. 
                            Consider using these hyperparameters for production.
                          </AlertDescription>
                        </Alert>
                      )}
                    </>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
