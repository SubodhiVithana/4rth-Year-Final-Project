import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Slider } from '../../components/ui/slider';
import { Switch } from '../../components/ui/switch';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { 
  LineChart, Brain, Zap, CheckCircle, AlertCircle, Loader2, 
  Download, TrendingUp, Target, BarChart3, Settings, Sliders
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';
import ReactECharts from 'echarts-for-react';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function Training() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [analyzing, setAnalyzing] = useState(false);
  const [training, setTraining] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [results, setResults] = useState(null);
  const [forecastPeriods, setForecastPeriods] = useState(6);
  const [selectedModel, setSelectedModel] = useState('auto');
  const [trainingMode, setTrainingMode] = useState('auto'); // 'auto' or 'advanced'
  
  // Forecast Start Date - NEW FEATURE
  const [forecastStartMonth, setForecastStartMonth] = useState(new Date().getMonth() + 1); // 1-12
  const [forecastStartYear, setForecastStartYear] = useState(new Date().getFullYear());
  
  // Generate year options (current year - 2 to current year + 5)
  const currentYear = new Date().getFullYear();
  const yearOptions = [];
  for (let y = currentYear - 2; y <= currentYear + 5; y++) {
    yearOptions.push(y);
  }
  
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Hyperparameters state
  const [hyperparams, setHyperparams] = useState({
    // Prophet
    prophet_yearly_seasonality: true,
    prophet_weekly_seasonality: false,
    prophet_daily_seasonality: false,
    prophet_seasonality_mode: 'additive',
    prophet_changepoint_prior_scale: 0.05,
    // ARIMA
    arima_p: 1,
    arima_d: 1,
    arima_q: 1,
    // Exponential Smoothing
    es_trend: 'add',
    es_seasonal: 'add',
    es_seasonal_periods: 12,
    es_damped_trend: false
  });

  // ML Models info
  const models = [
    {
      name: 'Prophet',
      description: 'Facebook\'s model for seasonal data with holidays',
      icon: Brain,
      color: 'cyan'
    },
    {
      name: 'ARIMA',
      description: 'Classical model using past values and errors',
      icon: BarChart3,
      color: 'emerald'
    },
    {
      name: 'Exponential Smoothing',
      description: 'Weights recent data more heavily',
      icon: TrendingUp,
      color: 'amber'
    },
    {
      name: 'Naive Baseline',
      description: 'Simple baseline for comparison',
      icon: Target,
      color: 'slate'
    }
  ];

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setAnalysis(null);
    setResults(null);

    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/ml/analyze-dataset`);
      setAnalysis(response.data);
      setSelectedModel(response.data.recommended_model);
      toast.success(`Analysis complete! Recommended: ${response.data.recommended_model}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleTrain = async () => {
    if (!analysis) {
      toast.error('Please analyze the dataset first');
      return;
    }

    setTraining(true);

    try {
      let response;
      
      // Format the start date
      const startDate = `${forecastStartYear}-${String(forecastStartMonth).padStart(2, '0')}-01`;
      
      if (trainingMode === 'advanced' && selectedModel !== 'auto') {
        // Use advanced endpoint with hyperparameters
        response = await axios.post(
          `${API}/tenant/${tenantId}/ml/train-advanced?model_name=${encodeURIComponent(selectedModel)}&forecast_periods=${forecastPeriods}&start_date=${startDate}`,
          hyperparams
        );
      } else {
        // Use standard endpoint
        response = await axios.post(
          `${API}/tenant/${tenantId}/ml/train?model_name=${selectedModel}&forecast_periods=${forecastPeriods}&start_date=${startDate}`
        );
      }
      
      setResults(response.data);
      toast.success('Training complete!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Training failed');
    } finally {
      setTraining(false);
    }
  };

  const downloadForecast = () => {
    if (!results) return;

    const csvContent = "data:text/csv;charset=utf-8," 
      + "Model,Date,Predicted Value\n"
      + Object.entries(results.results).flatMap(([model, data]) =>
          data.predictions.map(p => `${model},${p.date},${p.value}`)
        ).join("\n");

    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', 'forecast_results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Forecast downloaded');
  };

  // Prophet Hyperparameters UI
  const ProphetHyperparams = () => (
    <div className="space-y-4 p-4 bg-slate-800 rounded-lg">
      <h4 className="text-white font-medium flex items-center gap-2">
        <Brain className="w-4 h-4 text-cyan-500" />
        Prophet Parameters
      </h4>
      
      <div className="grid grid-cols-3 gap-4">
        <div className="flex items-center justify-between">
          <Label className="text-slate-400 text-sm">Yearly Seasonality</Label>
          <Switch
            checked={hyperparams.prophet_yearly_seasonality}
            onCheckedChange={(v) => setHyperparams({...hyperparams, prophet_yearly_seasonality: v})}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-slate-400 text-sm">Weekly Seasonality</Label>
          <Switch
            checked={hyperparams.prophet_weekly_seasonality}
            onCheckedChange={(v) => setHyperparams({...hyperparams, prophet_weekly_seasonality: v})}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-slate-400 text-sm">Daily Seasonality</Label>
          <Switch
            checked={hyperparams.prophet_daily_seasonality}
            onCheckedChange={(v) => setHyperparams({...hyperparams, prophet_daily_seasonality: v})}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label className="text-slate-400 text-sm">Seasonality Mode</Label>
        <Select 
          value={hyperparams.prophet_seasonality_mode} 
          onValueChange={(v) => setHyperparams({...hyperparams, prophet_seasonality_mode: v})}
        >
          <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-slate-800 border-slate-700">
            <SelectItem value="additive" className="text-white">Additive</SelectItem>
            <SelectItem value="multiplicative" className="text-white">Multiplicative</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-slate-500 text-xs">Use multiplicative for data where seasonality scales with trend</p>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label className="text-slate-400 text-sm">Changepoint Prior Scale</Label>
          <span className="text-cyan-400 text-sm font-mono">{hyperparams.prophet_changepoint_prior_scale}</span>
        </div>
        <Slider
          value={[hyperparams.prophet_changepoint_prior_scale * 100]}
          onValueChange={([v]) => setHyperparams({...hyperparams, prophet_changepoint_prior_scale: v / 100})}
          min={1}
          max={50}
          step={1}
          className="w-full"
        />
        <p className="text-slate-500 text-xs">Higher values allow more flexibility in trend changes (0.01-0.5)</p>
      </div>
    </div>
  );

  // ARIMA Hyperparameters UI
  const ARIMAHyperparams = () => (
    <div className="space-y-4 p-4 bg-slate-800 rounded-lg">
      <h4 className="text-white font-medium flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-emerald-500" />
        ARIMA Parameters (p, d, q)
      </h4>
      
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label className="text-slate-400 text-sm">p (AR Order)</Label>
            <span className="text-emerald-400 text-sm font-mono">{hyperparams.arima_p}</span>
          </div>
          <Slider
            value={[hyperparams.arima_p]}
            onValueChange={([v]) => setHyperparams({...hyperparams, arima_p: v})}
            min={0}
            max={5}
            step={1}
            className="w-full"
          />
          <p className="text-slate-500 text-xs">Auto-regressive order</p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between">
            <Label className="text-slate-400 text-sm">d (Differencing)</Label>
            <span className="text-emerald-400 text-sm font-mono">{hyperparams.arima_d}</span>
          </div>
          <Slider
            value={[hyperparams.arima_d]}
            onValueChange={([v]) => setHyperparams({...hyperparams, arima_d: v})}
            min={0}
            max={2}
            step={1}
            className="w-full"
          />
          <p className="text-slate-500 text-xs">Differencing order for stationarity</p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between">
            <Label className="text-slate-400 text-sm">q (MA Order)</Label>
            <span className="text-emerald-400 text-sm font-mono">{hyperparams.arima_q}</span>
          </div>
          <Slider
            value={[hyperparams.arima_q]}
            onValueChange={([v]) => setHyperparams({...hyperparams, arima_q: v})}
            min={0}
            max={5}
            step={1}
            className="w-full"
          />
          <p className="text-slate-500 text-xs">Moving average order</p>
        </div>
      </div>

      <Alert className="bg-slate-700/50 border-slate-600">
        <AlertCircle className="h-4 w-4 text-slate-400" />
        <AlertDescription className="text-slate-300 text-sm">
          Common orders: (1,1,1) for simple data, (2,1,2) for complex patterns. 
          Lower AIC/BIC values indicate better fit.
        </AlertDescription>
      </Alert>
    </div>
  );

  // Exponential Smoothing Hyperparameters UI
  const ESHyperparams = () => (
    <div className="space-y-4 p-4 bg-slate-800 rounded-lg">
      <h4 className="text-white font-medium flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-amber-500" />
        Exponential Smoothing Parameters
      </h4>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label className="text-slate-400 text-sm">Trend Component</Label>
          <Select 
            value={hyperparams.es_trend} 
            onValueChange={(v) => setHyperparams({...hyperparams, es_trend: v})}
          >
            <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="add" className="text-white">Additive</SelectItem>
              <SelectItem value="mul" className="text-white">Multiplicative</SelectItem>
              <SelectItem value="none" className="text-white">None</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-slate-400 text-sm">Seasonal Component</Label>
          <Select 
            value={hyperparams.es_seasonal} 
            onValueChange={(v) => setHyperparams({...hyperparams, es_seasonal: v})}
          >
            <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-700">
              <SelectItem value="add" className="text-white">Additive</SelectItem>
              <SelectItem value="mul" className="text-white">Multiplicative</SelectItem>
              <SelectItem value="none" className="text-white">None</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between">
          <Label className="text-slate-400 text-sm">Seasonal Periods</Label>
          <span className="text-amber-400 text-sm font-mono">{hyperparams.es_seasonal_periods}</span>
        </div>
        <Slider
          value={[hyperparams.es_seasonal_periods]}
          onValueChange={([v]) => setHyperparams({...hyperparams, es_seasonal_periods: v})}
          min={4}
          max={24}
          step={1}
          className="w-full"
        />
        <p className="text-slate-500 text-xs">Number of periods in a complete seasonal cycle (12 for monthly data)</p>
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-700/50 rounded-lg">
        <div>
          <Label className="text-slate-300 text-sm">Damped Trend</Label>
          <p className="text-slate-500 text-xs">Dampens trend to avoid unrealistic long-term forecasts</p>
        </div>
        <Switch
          checked={hyperparams.es_damped_trend}
          onCheckedChange={(v) => setHyperparams({...hyperparams, es_damped_trend: v})}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6" data-testid="training-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Training & Forecasting</h1>
          <p className="text-slate-400 mt-1">Auto-select or fine-tune ML models for your data</p>
        </div>
        {results && (
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              className="border-slate-700 text-white"
              onClick={downloadForecast}
            >
              <Download className="w-4 h-4 mr-2" />
              Download CSV
            </Button>
          </div>
        )}
      </div>

      {/* Models Overview */}
      <div className="grid md:grid-cols-4 gap-4">
        {models.map((model, i) => (
          <Card 
            key={i} 
            className={`bg-slate-900 border-slate-800 cursor-pointer transition-all ${
              analysis?.recommended_model === model.name 
                ? 'ring-2 ring-cyan-500' 
                : selectedModel === model.name && trainingMode === 'advanced'
                ? 'ring-2 ring-emerald-500'
                : ''
            }`}
            onClick={() => {
              if (trainingMode === 'advanced' && model.name !== 'Naive Baseline') {
                setSelectedModel(model.name);
              }
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-lg bg-${model.color}-500/20 flex items-center justify-center`}>
                  <model.icon className={`w-5 h-5 text-${model.color}-500`} />
                </div>
                <div className="flex flex-col">
                  {analysis?.recommended_model === model.name && (
                    <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 text-xs rounded-full w-fit">
                      Recommended
                    </span>
                  )}
                  {selectedModel === model.name && trainingMode === 'advanced' && (
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-xs rounded-full w-fit mt-1">
                      Selected
                    </span>
                  )}
                </div>
              </div>
              <h3 className="text-white font-medium">{model.name}</h3>
              <p className="text-slate-500 text-sm mt-1">{model.description}</p>
              
              {/* Show confidence if analyzed */}
              {analysis?.models && (
                <div className="mt-3">
                  {analysis.models.filter(m => m.name === model.name).map((m, j) => (
                    <div key={j}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-400">Confidence</span>
                        <span className={m.recommended ? 'text-cyan-400' : 'text-slate-400'}>
                          {(m.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <Progress value={m.confidence * 100} className="h-1" />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Analysis & Training */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Step 1: Analyze */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-cyan-500 text-white flex items-center justify-center text-sm">1</span>
              Analyze Dataset
            </CardTitle>
            <CardDescription>Auto-detect best model for your data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleAnalyze}
              disabled={analyzing}
              className="w-full bg-cyan-600 hover:bg-cyan-500 font-semibold py-5"
              data-testid="analyze-btn"
            >
              {analyzing ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
              ) : (
                <><Brain className="mr-2 h-4 w-4" />Analyze Dataset</>
              )}
            </Button>

            {/* Analysis Results */}
            {analysis && (
              <div className="space-y-4 mt-4">
                <Alert className="bg-emerald-950/30 border-emerald-500/30">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                  <AlertDescription className="text-emerald-300">
                    Recommended Model: <strong>{analysis.recommended_model}</strong>
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-xs">Records</p>
                    <p className="text-white font-bold">{analysis.analysis.total_records.toLocaleString()}</p>
                  </div>
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-xs">Time Periods</p>
                    <p className="text-white font-bold">{analysis.analysis.time_periods}</p>
                  </div>
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-xs">Seasonality</p>
                    <p className={analysis.analysis.has_seasonality ? 'text-emerald-500 font-bold' : 'text-slate-400'}>
                      {analysis.analysis.has_seasonality ? 'Detected' : 'Not enough data'}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-800 rounded-lg">
                    <p className="text-slate-400 text-xs">Trend</p>
                    <p className="text-white font-bold capitalize">{analysis.analysis.trend_direction}</p>
                  </div>
                </div>

                {/* Reasons for recommendation */}
                <div className="p-4 bg-slate-800 rounded-lg">
                  <p className="text-white font-medium mb-2">Why {analysis.recommended_model}?</p>
                  {analysis.models.filter(m => m.name === analysis.recommended_model).map((m, i) => (
                    <ul key={i} className="space-y-1">
                      {m.reasons.map((reason, j) => (
                        <li key={j} className="text-slate-400 text-sm flex items-start gap-2">
                          <CheckCircle className="w-4 h-4 text-cyan-500 mt-0.5 flex-shrink-0" />
                          {reason}
                        </li>
                      ))}
                    </ul>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Train */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center text-sm">2</span>
              Train & Forecast
            </CardTitle>
            <CardDescription>Generate predictions using recommended model</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Training Mode Tabs */}
            <Tabs value={trainingMode} onValueChange={setTrainingMode} className="w-full">
              <TabsList className="grid grid-cols-2 bg-slate-800">
                <TabsTrigger value="auto" className="data-[state=active]:bg-cyan-600">
                  <Zap className="w-4 h-4 mr-2" />
                  Auto
                </TabsTrigger>
                <TabsTrigger value="advanced" className="data-[state=active]:bg-emerald-600">
                  <Sliders className="w-4 h-4 mr-2" />
                  Advanced
                </TabsTrigger>
              </TabsList>

              <TabsContent value="auto" className="mt-4 space-y-4">
                <Alert className="bg-cyan-950/30 border-cyan-500/30">
                  <Brain className="h-4 w-4 text-cyan-500" />
                  <AlertDescription className="text-cyan-300 text-sm">
                    Auto mode uses the recommended model with optimized default parameters.
                  </AlertDescription>
                </Alert>
              </TabsContent>

              <TabsContent value="advanced" className="mt-4 space-y-4">
                {/* Model Selector for Advanced Mode */}
                <div className="space-y-2">
                  <Label className="text-slate-300">Select Model to Tune</Label>
                  <Select value={selectedModel} onValueChange={setSelectedModel}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                      <SelectValue placeholder="Select a model" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="Prophet" className="text-white">Prophet</SelectItem>
                      <SelectItem value="ARIMA" className="text-white">ARIMA</SelectItem>
                      <SelectItem value="Exponential Smoothing" className="text-white">Exponential Smoothing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Hyperparameter Controls */}
                {selectedModel === 'Prophet' && <ProphetHyperparams />}
                {selectedModel === 'ARIMA' && <ARIMAHyperparams />}
                {selectedModel === 'Exponential Smoothing' && <ESHyperparams />}
              </TabsContent>
            </Tabs>

            {/* Forecast Start Date - NEW */}
            <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
              <Label className="text-white font-medium mb-3 block">Forecast Start Date</Label>
              <p className="text-slate-400 text-sm mb-3">Select when to start the forecast (e.g., April 2026)</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-slate-400 text-xs mb-1 block">Month</Label>
                  <Select value={String(forecastStartMonth)} onValueChange={(v) => setForecastStartMonth(parseInt(v))}>
                    <SelectTrigger className="bg-slate-900 border-slate-600 text-white">
                      <SelectValue placeholder="Select month" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {monthNames.map((month, index) => (
                        <SelectItem key={index} value={String(index + 1)} className="text-white">
                          {month}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-slate-400 text-xs mb-1 block">Year</Label>
                  <Select value={String(forecastStartYear)} onValueChange={(v) => setForecastStartYear(parseInt(v))}>
                    <SelectTrigger className="bg-slate-900 border-slate-600 text-white">
                      <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {yearOptions.map((year) => (
                        <SelectItem key={year} value={String(year)} className="text-white">
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p className="text-cyan-400 text-xs mt-2">
                Forecast will start from: <span className="font-medium">{monthNames[forecastStartMonth - 1]} {forecastStartYear}</span>
              </p>
            </div>

            {/* Forecast Periods */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-slate-400">Forecast Periods</span>
                <span className="text-white font-medium">{forecastPeriods} months</span>
              </div>
              <Slider
                value={[forecastPeriods]}
                onValueChange={([v]) => setForecastPeriods(v)}
                min={1}
                max={24}
                step={1}
                className="w-full"
              />
            </div>

            <Button
              onClick={handleTrain}
              disabled={training || !analysis}
              className={`w-full font-semibold py-5 ${
                trainingMode === 'advanced' 
                  ? 'bg-emerald-600 hover:bg-emerald-500' 
                  : 'bg-cyan-600 hover:bg-cyan-500'
              }`}
              data-testid="train-btn"
            >
              {training ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Training Models...</>
              ) : (
                <><Zap className="mr-2 h-4 w-4" />
                  {trainingMode === 'advanced' ? `Train ${selectedModel}` : 'Run Training'}
                </>
              )}
            </Button>

            {!analysis && (
              <Alert className="bg-amber-950/30 border-amber-500/30">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                <AlertDescription className="text-amber-300">
                  Please analyze your dataset first to get model recommendations.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Results */}
      {results && (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Forecast Results</CardTitle>
            <CardDescription>
              Model used: {results.model_used} • {forecastPeriods} months forecast
              {results.hyperparameters && (
                <span className="ml-2 text-emerald-400">
                  (Custom Parameters)
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Show Hyperparameters if used */}
            {results.hyperparameters && (
              <div className="mb-6 p-4 bg-slate-800 rounded-lg">
                <h4 className="text-white font-medium mb-2 flex items-center gap-2">
                  <Settings className="w-4 h-4 text-emerald-500" />
                  Hyperparameters Used
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(results.hyperparameters).map(([key, value]) => (
                    <span key={key} className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded">
                      {key}: <span className="text-emerald-400">{String(value)}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Model Comparison */}
            <div className="grid md:grid-cols-4 gap-4 mb-6">
              {Object.entries(results.results).map(([model, data], i) => (
                <div key={i} className={`p-4 bg-slate-800 rounded-lg ${
                  model === results.model_used ? 'ring-2 ring-cyan-500' : ''
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white font-medium">{model}</span>
                    {model === results.model_used && (
                      <span className="text-xs bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded-full">Selected</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-slate-500">MAE</p>
                      <p className="text-white font-mono">{data.metrics.mae}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">MAPE</p>
                      <p className="text-white font-mono">{data.metrics.mape}%</p>
                    </div>
                    {data.metrics.aic && (
                      <div>
                        <p className="text-slate-500">AIC</p>
                        <p className="text-white font-mono">{data.metrics.aic}</p>
                      </div>
                    )}
                    {data.metrics.bic && (
                      <div>
                        <p className="text-slate-500">BIC</p>
                        <p className="text-white font-mono">{data.metrics.bic}</p>
                      </div>
                    )}
                    {data.metrics.sse && (
                      <div className="col-span-2">
                        <p className="text-slate-500">SSE</p>
                        <p className="text-white font-mono">{data.metrics.sse.toLocaleString()}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Predictions Chart - Visual Representation */}
            <div className="bg-slate-800 rounded-lg p-4 mb-6">
              <h4 className="text-white font-medium mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-cyan-500" />
                Forecast Chart
              </h4>
              <div className="h-80">
                {(() => {
                  // Prepare chart data
                  const modelNames = Object.keys(results.results);
                  const selectedModelData = results.results[results.model_used];
                  const dates = selectedModelData?.predictions.map(p => p.date) || [];
                  
                  const series = modelNames.map((model, idx) => ({
                    name: model,
                    type: 'line',
                    data: results.results[model].predictions.map(p => Math.round(p.value)),
                    smooth: true,
                    lineStyle: { 
                      width: model === results.model_used ? 3 : 1.5,
                      type: model === results.model_used ? 'solid' : 'dashed'
                    },
                    emphasis: { focus: 'series' },
                    itemStyle: {
                      color: model === results.model_used 
                        ? '#06b6d4' 
                        : ['#f59e0b', '#10b981', '#8b5cf6', '#ec4899'][idx % 4]
                    }
                  }));

                  const chartOption = {
                    tooltip: {
                      trigger: 'axis',
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderColor: '#334155',
                      textStyle: { color: '#e2e8f0' }
                    },
                    legend: {
                      data: modelNames,
                      bottom: 0,
                      textStyle: { color: '#94a3b8' }
                    },
                    grid: { top: 20, right: 20, bottom: 50, left: 60 },
                    xAxis: {
                      type: 'category',
                      data: dates,
                      axisLine: { lineStyle: { color: '#475569' } },
                      axisLabel: { color: '#94a3b8', rotate: 45 }
                    },
                    yAxis: {
                      type: 'value',
                      axisLine: { lineStyle: { color: '#475569' } },
                      axisLabel: { color: '#94a3b8', formatter: (val) => val.toLocaleString() },
                      splitLine: { lineStyle: { color: '#334155' } }
                    },
                    series: series
                  };

                  return (
                    <ReactECharts 
                      option={chartOption} 
                      style={{ height: '100%', width: '100%' }}
                      opts={{ renderer: 'canvas' }}
                    />
                  );
                })()}
              </div>
              <p className="text-slate-500 text-xs mt-2 text-center">
                Solid line shows the recommended model ({results.model_used}). Dashed lines show alternative models.
              </p>
            </div>

            {/* Predictions Table */}
            <div className="bg-slate-800 rounded-lg p-4">
              <h4 className="text-white font-medium mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-500" />
                Forecast Data Table
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th className="text-left p-2 text-slate-400">Period</th>
                      {Object.keys(results.results).map((model, i) => (
                        <th key={i} className="text-right p-2 text-slate-400">{model}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.results[Object.keys(results.results)[0]].predictions.map((_, rowIndex) => (
                      <tr key={rowIndex} className="border-b border-slate-700/50">
                        <td className="p-2 text-white">
                          {results.results[Object.keys(results.results)[0]].predictions[rowIndex].date}
                        </td>
                        {Object.entries(results.results).map(([model, data], colIndex) => (
                          <td key={colIndex} className={`p-2 text-right font-mono ${
                            model === results.model_used ? 'text-cyan-400' : 'text-slate-300'
                          }`}>
                            {Math.round(data.predictions[rowIndex]?.value || 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
