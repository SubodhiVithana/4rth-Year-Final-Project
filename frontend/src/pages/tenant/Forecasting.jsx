import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { 
  LineChart, Globe, Server, Zap, Play, Users, TrendingUp, RefreshCw, Loader2, CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Forecasting() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [training, setTraining] = useState(false);
  const [federating, setFederating] = useState(false);

  useEffect(() => {
    fetchForecastData();
  }, [tenantId]);

  const fetchForecastData = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/forecast`);
      setData(response.data);
    } catch (error) {
      toast.error('Failed to load forecast data');
    } finally {
      setLoading(false);
    }
  };

  const handleLocalTraining = async () => {
    setTraining(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/train`);
      toast.success('Local model training completed!');
      setData(prev => ({ ...prev, local_model: response.data.model }));
      fetchForecastData();
    } catch (error) {
      toast.error('Training failed');
    } finally {
      setTraining(false);
    }
  };

  const handleFederatedRound = async () => {
    setFederating(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/federate`);
      toast.success('Joined federated round successfully!');
      setData(prev => ({ ...prev, global_model: response.data.global_model }));
      fetchForecastData();
    } catch (error) {
      toast.error('Failed to join federated round');
    } finally {
      setFederating(false);
    }
  };

  // Combined forecast chart
  const forecastChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    legend: {
      data: ['Local Model', 'Global Model', 'Confidence Range'],
      textStyle: { color: '#a1a1aa' },
      top: 0
    },
    grid: { top: 40, right: 30, bottom: 30, left: 60 },
    xAxis: {
      type: 'category',
      data: data?.local_forecast?.map(f => f.month) || [],
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa' }
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: '#404040' } },
      axisLabel: { color: '#a1a1aa', formatter: val => `${(val / 1000).toFixed(0)}K` },
      splitLine: { lineStyle: { color: '#262626' } }
    },
    series: [
      {
        name: 'Confidence Range',
        type: 'line',
        data: data?.local_forecast?.map(f => [f.lower, f.upper]) || [],
        lineStyle: { opacity: 0 },
        areaStyle: { color: 'rgba(14, 165, 233, 0.1)' },
        stack: 'confidence',
        symbol: 'none'
      },
      {
        name: 'Local Model',
        type: 'line',
        data: data?.local_forecast?.map(f => f.predicted) || [],
        smooth: true,
        lineStyle: { color: '#0ea5e9', width: 3 },
        itemStyle: { color: '#0ea5e9' },
        symbol: 'circle',
        symbolSize: 8
      },
      {
        name: 'Global Model',
        type: 'line',
        data: data?.global_forecast?.map(f => f.predicted) || [],
        smooth: true,
        lineStyle: { color: '#f97316', width: 3, type: 'dashed' },
        itemStyle: { color: '#f97316' },
        symbol: 'diamond',
        symbolSize: 8
      }
    ]
  };

  // Model comparison chart
  const comparisonChartOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(23, 23, 23, 0.95)',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      textStyle: { color: '#fff' }
    },
    radar: {
      indicator: [
        { name: 'Accuracy', max: 100 },
        { name: 'Speed', max: 100 },
        { name: 'Data Privacy', max: 100 },
        { name: 'Collaboration', max: 100 }
      ],
      axisLine: { lineStyle: { color: '#404040' } },
      splitLine: { lineStyle: { color: '#262626' } },
      axisName: { color: '#a1a1aa' }
    },
    series: [{
      type: 'radar',
      data: [
        {
          value: [85, 90, 100, 20],
          name: 'Local Model',
          lineStyle: { color: '#0ea5e9' },
          areaStyle: { color: 'rgba(14, 165, 233, 0.3)' },
          itemStyle: { color: '#0ea5e9' }
        },
        {
          value: [92, 70, 95, 100],
          name: 'Global Model',
          lineStyle: { color: '#f97316' },
          areaStyle: { color: 'rgba(249, 115, 22, 0.3)' },
          itemStyle: { color: '#f97316' }
        }
      ]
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
    <div className="space-y-6" data-testid="forecasting-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
            {t('forecasting')}
          </h1>
          <p className="text-neutral-400 mt-1">Compare local and federated global model forecasts</p>
        </div>
        <Button variant="outline" className="border-white/20 text-white" onClick={fetchForecastData}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Action Cards */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Local Training */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <LineChart className="w-5 h-5 text-sky-500" />
              {t('localForecast')}
            </CardTitle>
            <CardDescription>Train model on your company's data only</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">Version</p>
                <p className="text-lg font-mono text-white">{data?.local_model?.version || 'N/A'}</p>
              </div>
              <div className="p-3 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">MAPE</p>
                <p className="text-lg font-bold text-emerald-500">{data?.local_model?.mape || 'N/A'}%</p>
              </div>
            </div>
            <p className="text-neutral-500 text-sm">
              Last trained: {data?.local_model?.last_trained ? new Date(data.local_model.last_trained).toLocaleString() : 'Never'}
            </p>
            <Button
              onClick={handleLocalTraining}
              disabled={training}
              className="w-full bg-sky-600 hover:bg-sky-500 font-bold uppercase tracking-wider"
              data-testid="run-training-btn"
            >
              {training ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Training...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  {t('runLocalTraining')}
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Federated Round */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Globe className="w-5 h-5 text-orange-500" />
              {t('globalForecast')}
            </CardTitle>
            <CardDescription>Contribute to federated global model</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">Version</p>
                <p className="text-lg font-mono text-white">{data?.global_model?.version || 'N/A'}</p>
              </div>
              <div className="p-3 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">MAPE</p>
                <p className="text-lg font-bold text-emerald-500">{data?.global_model?.mape || 'N/A'}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-neutral-500 text-sm">
              <Users className="w-4 h-4" />
              {data?.global_model?.participants || 0} participants in last round
            </div>
            <Button
              onClick={handleFederatedRound}
              disabled={federating}
              className="w-full bg-orange-600 hover:bg-orange-500 font-bold uppercase tracking-wider"
              data-testid="join-federated-btn"
            >
              {federating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Joining...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  {t('joinFederatedRound')}
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Forecast Chart */}
      <Card className="bg-neutral-900/80 border-white/5">
        <CardHeader>
          <CardTitle className="font-heading text-lg">Forecast Comparison</CardTitle>
          <CardDescription>Local vs Global model predictions for next 6 months</CardDescription>
        </CardHeader>
        <CardContent>
          <ReactECharts option={forecastChartOption} style={{ height: 350 }} />
        </CardContent>
      </Card>

      {/* Model Status & Comparison */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Global Model Status */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Server className="w-5 h-5 text-purple-500" />
              {t('globalModelStatus')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">{t('modelVersion')}</p>
                <p className="text-xl font-mono text-white">{data?.global_model?.version}</p>
              </div>
              <div className="p-4 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">{t('participants')}</p>
                <p className="text-xl font-bold text-white">{data?.global_model?.participants}</p>
              </div>
              <div className="p-4 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">MAE</p>
                <p className="text-xl font-bold text-emerald-500">{data?.global_model?.mae}</p>
              </div>
              <div className="p-4 bg-neutral-800 rounded-sm">
                <p className="text-neutral-400 text-xs uppercase">MAPE</p>
                <p className="text-xl font-bold text-emerald-500">{data?.global_model?.mape}%</p>
              </div>
            </div>
            <div className="p-4 bg-purple-950/30 border border-purple-500/30 rounded-sm">
              <p className="text-purple-300 text-sm flex items-center">
                <CheckCircle className="w-4 h-4 mr-2" />
                {t('lastRound')}: {data?.global_model?.last_round ? new Date(data.global_model.last_round).toLocaleString() : 'N/A'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Model Comparison Radar */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg">Model Comparison</CardTitle>
            <CardDescription>Local vs Global model characteristics</CardDescription>
          </CardHeader>
          <CardContent>
            <ReactECharts option={comparisonChartOption} style={{ height: 280 }} />
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-sky-500 rounded-full" />
                <span className="text-neutral-400 text-sm">Local Model</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-neutral-400 text-sm">Global Model</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Info Alert */}
      <Alert className="bg-sky-950/30 border-sky-500/30">
        <Globe className="h-4 w-4 text-sky-500" />
        <AlertDescription className="text-sky-200">
          <strong>Federated Learning:</strong> Only model weights are shared, never your raw data. 
          The global model improves from collective intelligence while preserving data privacy.
        </AlertDescription>
      </Alert>
    </div>
  );
}
