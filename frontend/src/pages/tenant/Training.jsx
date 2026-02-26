import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Slider } from '../../components/ui/slider';
import { 
  LineChart, Brain, Zap, CheckCircle, AlertCircle, Loader2, 
  Download, TrendingUp, Target, BarChart3
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Training() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [analyzing, setAnalyzing] = useState(false);
  const [training, setTraining] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [results, setResults] = useState(null);
  const [forecastPeriods, setForecastPeriods] = useState(6);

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
      const response = await axios.post(
        `${API}/tenant/${tenantId}/ml/train?model_name=auto&forecast_periods=${forecastPeriods}`
      );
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

  return (
    <div className="space-y-6" data-testid="training-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Training & Forecasting</h1>
          <p className="text-slate-400 mt-1">Auto-select best ML model for your data</p>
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
            className={`bg-slate-900 border-slate-800 ${
              analysis?.recommended_model === model.name 
                ? 'ring-2 ring-cyan-500' 
                : ''
            }`}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 rounded-lg bg-${model.color}-500/20 flex items-center justify-center`}>
                  <model.icon className={`w-5 h-5 text-${model.color}-500`} />
                </div>
                {analysis?.recommended_model === model.name && (
                  <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 text-xs rounded-full">
                    Recommended
                  </span>
                )}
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
              className="w-full bg-emerald-600 hover:bg-emerald-500 font-semibold py-5"
              data-testid="train-btn"
            >
              {training ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Training Models...</>
              ) : (
                <><Zap className="mr-2 h-4 w-4" />Run Training</>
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
            </CardDescription>
          </CardHeader>
          <CardContent>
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
                  </div>
                </div>
              ))}
            </div>

            {/* Predictions Chart */}
            <div className="bg-slate-800 rounded-lg p-4">
              <h4 className="text-white font-medium mb-4">Forecast Predictions</h4>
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
