import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import * as echarts from 'echarts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { 
  TrendingUp, MapPin, Package, Target, Database, BarChart3, Upload, LineChart
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function Overview() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const mapRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    fetchOverview();
  }, [tenantId]);

  // Initialize ECharts map when regional data changes
  useEffect(() => {
    if (data?.regional_sales && mapRef.current) {
      initMap();
    }
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
      }
    };
  }, [data?.regional_sales]);

  const initMap = async () => {
    try {
      // Fetch GeoJSON
      const response = await fetch('/sri-lanka-provinces.geojson');
      const geoJson = await response.json();
      
      // Register map with ECharts
      echarts.registerMap('sri-lanka', geoJson);
      
      // Dispose existing chart if any
      if (chartInstance.current) {
        chartInstance.current.dispose();
      }
      
      // Create chart instance
      chartInstance.current = echarts.init(mapRef.current, 'dark');
      
      // Map zone/city names to province names
      const zoneToProvince = {
        'Colombo': 'Western',
        'Gampaha': 'Western',
        'Kalutara': 'Western',
        'Western': 'Western',
        'Kandy': 'Central',
        'Matale': 'Central',
        'Nuwara Eliya': 'Central',
        'Central': 'Central',
        'Central A': 'Central',
        'Central B': 'Central',
        'Galle': 'Southern',
        'Matara': 'Southern',
        'Hambantota': 'Southern',
        'Southern': 'Southern',
        'Jaffna': 'Northern',
        'Kilinochchi': 'Northern',
        'Mannar': 'Northern',
        'Mullaitivu': 'Northern',
        'Vavuniya': 'Northern',
        'Northern': 'Northern',
        'Trincomalee': 'Eastern',
        'Batticaloa': 'Eastern',
        'Ampara': 'Eastern',
        'Eastern': 'Eastern',
        'East': 'Eastern',
        'Kurunegala': 'North Western',
        'Puttalam': 'North Western',
        'North Western': 'North Western',
        'Anuradhapura': 'North Central',
        'Polonnaruwa': 'North Central',
        'North Central': 'North Central',
        'Badulla': 'Uva',
        'Monaragala': 'Uva',
        'Uva': 'Uva',
        'Ratnapura': 'Sabaragamuwa',
        'Kegalle': 'Sabaragamuwa',
        'Sabaragamuwa': 'Sabaragamuwa'
      };
      
      // Aggregate sales by province
      const provinceSales = {};
      data.regional_sales.forEach(item => {
        const province = zoneToProvince[item.region] || item.region;
        if (!provinceSales[province]) {
          provinceSales[province] = 0;
        }
        provinceSales[province] += item.sales || 0;
      });
      
      // Prepare data for map
      const mapData = Object.entries(provinceSales).map(([name, value]) => ({
        name,
        value: Math.round(value)
      }));
      
      const maxSales = Math.max(...mapData.map(d => d.value));
      
      const option = {
        backgroundColor: 'transparent',
        tooltip: {
          trigger: 'item',
          formatter: function(params) {
            return `<div style="padding: 8px;">
              <strong>${params.name}</strong><br/>
              Sales: ${params.value?.toLocaleString() || 'No data'}
            </div>`;
          },
          backgroundColor: '#1e293b',
          borderColor: '#334155',
          textStyle: { color: '#fff' }
        },
        visualMap: {
          min: 0,
          max: maxSales,
          text: ['High', 'Low'],
          realtime: false,
          calculable: true,
          inRange: {
            color: ['#164e63', '#0891b2', '#06b6d4', '#22d3ee']
          },
          textStyle: { color: '#94a3b8' },
          left: 'left',
          top: 'bottom'
        },
        series: [
          {
            name: 'Sales by Region',
            type: 'map',
            map: 'sri-lanka',
            roam: true,
            zoom: 1.2,
            label: {
              show: true,
              color: '#fff',
              fontSize: 10
            },
            emphasis: {
              label: { show: true, color: '#fff' },
              itemStyle: { areaColor: '#0ea5e9' }
            },
            itemStyle: {
              borderColor: '#334155',
              borderWidth: 1
            },
            data: mapData
          }
        ]
      };
      
      chartInstance.current.setOption(option);
      
      // Handle resize
      const handleResize = () => chartInstance.current?.resize();
      window.addEventListener('resize', handleResize);
      
      // Handle click for drill-down
      chartInstance.current.on('click', (params) => {
        if (params.name) {
          navigate(`/tenant/${tenantId}/drilldown?region=${params.name}`);
        }
      });
      
    } catch (error) {
      console.error('Failed to initialize map:', error);
    }
  };

  const fetchOverview = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/overview`);
      setData(response.data);
    } catch (error) {
      toast.error('Failed to load overview data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const hasData = kpis.records_count > 0;

  return (
    <div className="space-y-6" data-testid="overview-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">{t('overview')}</h1>
          <p className="text-slate-400 mt-1">
            {hasData ? `${kpis.records_count.toLocaleString()} records loaded` : 'Upload data to get started'}
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            className="border-slate-600 text-slate-300 hover:bg-slate-800"
            onClick={() => navigate('/network-hub')}
          >
            <MapPin className="w-4 h-4 mr-2" />
            Network Hub
          </Button>
          <Button 
            variant="outline" 
            className="border-slate-600 text-slate-300 hover:bg-slate-800"
            onClick={() => navigate('/common-hub')}
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Common Hub
          </Button>
          <Button 
            variant="outline" 
            className="border-slate-700 text-white"
            onClick={() => navigate(`/tenant/${tenantId}/upload`)}
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload Data
          </Button>
          <Button 
            className="bg-cyan-600 hover:bg-cyan-500"
            onClick={() => navigate(`/tenant/${tenantId}/training`)}
            disabled={!hasData}
          >
            <LineChart className="w-4 h-4 mr-2" />
            Run Forecast
          </Button>
        </div>
      </div>

      {/* No Data Message */}
      {!hasData && (
        <Card className="bg-amber-950/30 border-amber-500/30">
          <CardContent className="p-6 text-center">
            <Database className="w-16 h-16 text-amber-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No Data Yet</h3>
            <p className="text-slate-400 mb-4">
              Upload your sales data to see KPIs, charts, and run ML models.
            </p>
            <Button 
              onClick={() => navigate(`/tenant/${tenantId}/upload`)}
              className="bg-amber-600 hover:bg-amber-500"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload Sales Data
            </Button>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      {hasData && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <TrendingUp className="w-4 h-4" />
                  {t('totalSales')}
                </div>
                <p className="text-2xl font-bold text-white">
                  {kpis.total_sales?.toLocaleString() || 0}
                </p>
                <p className="text-xs text-slate-500">Net Sales Qty</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <BarChart3 className="w-4 h-4" />
                  {t('growth')}
                </div>
                <p className={`text-2xl font-bold ${kpis.growth >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                  {kpis.growth >= 0 ? '+' : ''}{kpis.growth}%
                </p>
                <p className="text-xs text-slate-500">vs previous</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <MapPin className="w-4 h-4" />
                  {t('topRegion')}
                </div>
                <p className="text-xl font-bold text-white truncate">
                  {kpis.top_region || 'N/A'}
                </p>
                <p className="text-xs text-slate-500">Best performer</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <Package className="w-4 h-4" />
                  {t('topProduct')}
                </div>
                <p className="text-xl font-bold text-white truncate">
                  {kpis.top_product || 'N/A'}
                </p>
                <p className="text-xs text-slate-500">Top brand</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <Target className="w-4 h-4" />
                  {t('forecastAccuracy')}
                </div>
                <p className="text-2xl font-bold text-emerald-500">
                  {kpis.forecast_accuracy}%
                </p>
                <p className="text-xs text-slate-500">Model accuracy</p>
              </CardContent>
            </Card>

            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
                  <Database className="w-4 h-4" />
                  Data Quality
                </div>
                <p className={`text-2xl font-bold ${kpis.data_quality_score >= 80 ? 'text-emerald-500' : kpis.data_quality_score >= 60 ? 'text-amber-500' : 'text-red-500'}`}>
                  {kpis.data_quality_score}%
                </p>
                <p className="text-xs text-slate-500">Quality score</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Row */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Monthly Sales */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Monthly Sales Trend</CardTitle>
                <CardDescription>Net sales quantity by month</CardDescription>
              </CardHeader>
              <CardContent>
                {data?.monthly_sales?.length > 0 ? (
                  <div className="h-64 flex items-end gap-2">
                    {data.monthly_sales.slice(-12).map((item, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center">
                        <div 
                          className="w-full bg-cyan-600 rounded-t"
                          style={{ 
                            height: `${Math.max(20, (item.sales / Math.max(...data.monthly_sales.map(s => s.sales))) * 200)}px` 
                          }}
                        />
                        <p className="text-xs text-slate-500 mt-2 rotate-45 origin-left">
                          {item.month}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-slate-500">
                    No monthly data available
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Sri Lanka Map */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-cyan-500" />
                  Sales by Region (Sri Lanka)
                </CardTitle>
                <CardDescription>Click a province to drill down</CardDescription>
              </CardHeader>
              <CardContent>
                {data?.regional_sales?.length > 0 ? (
                  <div ref={mapRef} className="h-72 w-full" data-testid="sri-lanka-map" />
                ) : (
                  <div className="h-72 flex items-center justify-center text-slate-500">
                    No regional data available
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Regional Sales Bar List */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Regional Performance</CardTitle>
              <CardDescription>Click region to see detailed breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {data?.regional_sales?.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-3">
                  {data.regional_sales.slice(0, 8).map((item, i) => (
                    <div 
                      key={i} 
                      className="cursor-pointer hover:bg-slate-800 p-3 rounded-lg transition-colors border border-slate-800"
                      onClick={() => navigate(`/tenant/${tenantId}/drilldown?region=${item.region}`)}
                    >
                      <div className="flex justify-between mb-2">
                        <span className="text-white font-medium">{item.region}</span>
                        <span className="text-cyan-400 font-mono">{item.sales.toLocaleString()}</span>
                      </div>
                      <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full"
                          style={{ width: `${(item.sales / data.regional_sales[0].sales) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500">
                  No regional data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Category/Brand Sales */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Sales by Brand</CardTitle>
              <CardDescription>Top 10 brands by net sales quantity</CardDescription>
            </CardHeader>
            <CardContent>
              {data?.category_sales?.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  {data.category_sales.map((item, i) => (
                    <div 
                      key={i}
                      className="p-4 bg-slate-800 rounded-lg cursor-pointer hover:bg-slate-700 transition-colors"
                      onClick={() => navigate(`/tenant/${tenantId}/drilldown?brand=${item.category}`)}
                    >
                      <p className="text-white font-medium truncate">{item.category}</p>
                      <p className="text-2xl font-bold text-cyan-500">{item.sales.toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500">
                  No brand data available
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card 
              className="bg-gradient-to-br from-cyan-900/50 to-slate-900 border-cyan-500/30 cursor-pointer hover:border-cyan-400 transition-all"
              onClick={() => navigate(`/tenant/${tenantId}/training`)}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <LineChart className="w-10 h-10 text-cyan-400" />
                <div>
                  <h3 className="text-white font-semibold">Run Forecast</h3>
                  <p className="text-slate-400 text-sm">Prophet, ARIMA, Exp. Smoothing</p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30 cursor-pointer hover:border-emerald-400 transition-all"
              onClick={() => navigate(`/tenant/${tenantId}/combo-engine`)}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <Package className="w-10 h-10 text-emerald-400" />
                <div>
                  <h3 className="text-white font-semibold">Find Bundles</h3>
                  <p className="text-slate-400 text-sm">Apriori & FP-Growth</p>
                </div>
              </CardContent>
            </Card>

            <Card 
              className="bg-gradient-to-br from-purple-900/50 to-slate-900 border-purple-500/30 cursor-pointer hover:border-purple-400 transition-all"
              onClick={() => navigate(`/tenant/${tenantId}/kpi-testing`)}
            >
              <CardContent className="p-6 flex items-center gap-4">
                <Target className="w-10 h-10 text-purple-400" />
                <div>
                  <h3 className="text-white font-semibold">A/B Testing</h3>
                  <p className="text-slate-400 text-sm">T-Test & Cohen's d</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
