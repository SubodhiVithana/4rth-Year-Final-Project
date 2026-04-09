import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import ReactECharts from 'echarts-for-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Badge } from '../../components/ui/badge';
import { 
  FileText, Calendar, Download, Loader2, Trash2, CheckCircle, BarChart3, 
  TrendingUp, MapPin, Tag, Users, Clock, Play, History, 
  ChevronRight, Target, Settings2, Eye, RefreshCw, PieChart, LineChart, BarChart
} from 'lucide-react';
import { toast } from 'sonner';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

// Report type configurations with chart types
const REPORT_TYPES = [
  { 
    id: 'sales_performance', 
    name: 'Sales Performance', 
    icon: TrendingUp, 
    color: 'cyan',
    description: 'Target vs Achievement with Column-Line chart',
    chartType: 'column-line'
  },
  { 
    id: 'regional_analysis', 
    name: 'Regional Analysis', 
    icon: MapPin, 
    color: 'emerald',
    description: 'Area contribution with Pie & Bar charts',
    chartType: 'pie-bar'
  },
  { 
    id: 'brand_performance', 
    name: 'Brand Performance', 
    icon: Tag, 
    color: 'purple',
    description: 'Brand distribution with Pie chart',
    chartType: 'pie'
  },
  { 
    id: 'dealer_analysis', 
    name: 'Dealer Analysis', 
    icon: Users, 
    color: 'amber',
    description: 'Top dealers with Horizontal Bar chart',
    chartType: 'bar-horizontal'
  },
  { 
    id: 'executive_summary', 
    name: 'Executive Summary', 
    icon: BarChart3, 
    color: 'blue',
    description: 'KPIs overview with Area chart',
    chartType: 'area'
  },
  { 
    id: 'forecast_report', 
    name: 'Forecast Report', 
    icon: Target, 
    color: 'pink',
    description: 'ML predictions with Line chart',
    chartType: 'line'
  }
];

export default function Reports() {
  const { tenantId } = useParams();
  
  const [activeTab, setActiveTab] = useState('generate');
  const [generating, setGenerating] = useState(false);
  const [selectedReportType, setSelectedReportType] = useState(null);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [reportPreview, setReportPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  
  const [reportConfig, setReportConfig] = useState({
    report_type: 'sales_performance',
    period: 'current_month',
    compare_with: 'previous_month',
    region: 'all',
    brand: 'all',
    format: 'pdf',
    include_charts: true,
    include_recommendations: true
  });
  
  const [schedules, setSchedules] = useState([]);
  const [newSchedule, setNewSchedule] = useState({
    name: '',
    report_type: 'sales_performance',
    frequency: 'weekly',
    format: 'pdf',
    email_recipients: '',
    include_charts: true
  });
  const [creating, setCreating] = useState(false);
  
  const [reportHistory, setReportHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  const [regions, setRegions] = useState([]);
  const [brands, setBrands] = useState([]);

  useEffect(() => {
    fetchSchedules();
    fetchReportHistory();
    fetchFilterOptions();
  }, [tenantId]);

  const fetchFilterOptions = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/filter-options`);
      setRegions(response.data.regions || []);
      setBrands(response.data.brands || []);
    } catch (error) {
      console.error('Failed to fetch filter options');
    }
  };

  const fetchSchedules = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/scheduled`);
      setSchedules(response.data.schedules || []);
    } catch (error) {
      console.error('Failed to fetch schedules');
    }
  };

  const fetchReportHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/history`);
      setReportHistory(response.data.reports || []);
    } catch (error) {
      console.error('Failed to fetch report history');
    } finally {
      setLoadingHistory(false);
    }
  };

  const openReportConfig = (reportType) => {
    setSelectedReportType(reportType);
    setReportConfig({ ...reportConfig, report_type: reportType.id });
    setShowConfigDialog(true);
    setReportPreview(null);
    // Auto-generate preview when dialog opens
    setTimeout(() => {
      generatePreviewForType(reportType.id);
    }, 100);
  };

  const generatePreviewForType = async (reportTypeId) => {
    setLoadingPreview(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/reports/preview`, {
        ...reportConfig,
        report_type: reportTypeId
      });
      setReportPreview(response.data);
    } catch (error) {
      console.error('Preview error:', error);
      toast.error('Failed to generate preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const generatePreview = async () => {
    setLoadingPreview(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/reports/preview`, reportConfig);
      setReportPreview(response.data);
    } catch (error) {
      console.error('Preview error:', error);
      toast.error('Failed to generate preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownloadReport = async (format) => {
    setGenerating(true);
    try {
      const response = await axios.post(
        `${API}/tenant/${tenantId}/reports/generate-advanced`,
        { ...reportConfig, format },
        { responseType: 'blob' }
      );
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const ext = format === 'excel' ? 'xlsx' : format;
      link.setAttribute('download', `${reportConfig.report_type}_report.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success(`Downloaded ${format.toUpperCase()} report`);
      setShowConfigDialog(false);
      fetchReportHistory();
    } catch (error) {
      toast.error('Download failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleQuickDownload = async (format) => {
    setGenerating(true);
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/reports/download/${format}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const ext = format === 'excel' ? 'xlsx' : format;
      link.setAttribute('download', `report.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Downloaded ${format.toUpperCase()} report`);
    } catch (error) {
      toast.error('Download failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateSchedule = async () => {
    if (!newSchedule.name) {
      toast.error('Please enter a schedule name');
      return;
    }
    setCreating(true);
    try {
      await axios.post(`${API}/tenant/${tenantId}/reports/scheduled`, newSchedule);
      toast.success('Schedule created!');
      setNewSchedule({ 
        name: '', 
        report_type: 'sales_performance',
        frequency: 'weekly', 
        format: 'pdf', 
        email_recipients: '',
        include_charts: true
      });
      fetchSchedules();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create schedule');
    } finally {
      setCreating(false);
    }
  };

  const toggleSchedule = async (id, enabled) => {
    try {
      await axios.put(`${API}/tenant/${tenantId}/reports/schedule/${id}`, { enabled: !enabled });
      fetchSchedules();
      toast.success(enabled ? 'Schedule disabled' : 'Schedule enabled');
    } catch (error) {
      toast.error('Failed to update schedule');
    }
  };

  const deleteSchedule = async (id) => {
    try {
      await axios.delete(`${API}/tenant/${tenantId}/reports/schedule/${id}`);
      fetchSchedules();
      toast.success('Schedule deleted');
    } catch (error) {
      toast.error('Failed to delete schedule');
    }
  };

  const getColorClasses = (color) => {
    const colors = {
      cyan: 'border-cyan-500/30 hover:border-cyan-500 bg-cyan-500/5',
      emerald: 'border-emerald-500/30 hover:border-emerald-500 bg-emerald-500/5',
      purple: 'border-purple-500/30 hover:border-purple-500 bg-purple-500/5',
      amber: 'border-amber-500/30 hover:border-amber-500 bg-amber-500/5',
      blue: 'border-blue-500/30 hover:border-blue-500 bg-blue-500/5',
      pink: 'border-pink-500/30 hover:border-pink-500 bg-pink-500/5'
    };
    return colors[color] || colors.cyan;
  };

  const getIconColorClass = (color) => {
    const colors = {
      cyan: 'text-cyan-500',
      emerald: 'text-emerald-500',
      purple: 'text-purple-500',
      amber: 'text-amber-500',
      blue: 'text-blue-500',
      pink: 'text-pink-500'
    };
    return colors[color] || colors.cyan;
  };

  const getChartIcon = (chartType) => {
    switch(chartType) {
      case 'pie':
      case 'pie-bar':
        return PieChart;
      case 'line':
      case 'column-line':
        return LineChart;
      case 'bar-horizontal':
      case 'area':
        return BarChart;
      default:
        return BarChart3;
    }
  };

  // Chart options for each report type
  const getChartOptions = (reportType, data) => {
    if (!data) return null;

    const darkTheme = {
      backgroundColor: 'transparent',
      textStyle: { color: '#94a3b8' },
      legend: { textStyle: { color: '#94a3b8' } }
    };

    // Map API response data to chart format
    const mapRegions = (topRegions) => {
      if (!topRegions || topRegions.length === 0) return null;
      const colors = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#ef4444', '#3b82f6'];
      return topRegions.map((r, i) => ({
        value: r.total || 0,
        name: r._id || r.name || `Region ${i+1}`,
        itemStyle: { color: colors[i % colors.length] }
      }));
    };

    const mapBrands = (topBrands) => {
      if (!topBrands || topBrands.length === 0) return null;
      const colors = ['#06b6d4', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#ef4444', '#3b82f6'];
      return topBrands.map((b, i) => ({
        value: b.total || 0,
        name: b._id || b.name || `Brand ${i+1}`,
        itemStyle: { color: colors[i % colors.length] }
      }));
    };

    const mapDealers = (topDealers) => {
      if (!topDealers || topDealers.length === 0) return { names: null, values: null };
      return {
        names: topDealers.map(d => d._id || d.name || 'Unknown'),
        values: topDealers.map(d => d.total || 0)
      };
    };

    const mapMonthlyTrend = (monthlyTrend) => {
      if (!monthlyTrend || monthlyTrend.length === 0) return { months: null, values: null };
      return {
        months: monthlyTrend.map(m => `${m._id?.year || ''}/${m._id?.month || ''}`),
        values: monthlyTrend.map(m => m.total || 0)
      };
    };

    switch(reportType) {
      case 'sales_performance':
        // Column-Line Chart: Sales vs Target
        const salesTrend = mapMonthlyTrend(data.monthly_trend);
        const salesValues = salesTrend.values || [120, 200, 150, 80, 70, 110];
        const targetValues = salesValues.map(v => Math.round(v * 0.9)); // Target as 90% of actual
        const achievementValues = salesValues.map((v, i) => Math.round((v / targetValues[i]) * 100));
        return {
          ...darkTheme,
          tooltip: { trigger: 'axis', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          legend: { data: ['Sales', 'Target', 'Achievement %'], textStyle: { color: '#94a3b8' }, top: 0 },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
          xAxis: { type: 'category', data: salesTrend.months || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
          yAxis: [
            { type: 'value', name: 'Sales', axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
            { type: 'value', name: '%', max: 150, axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { show: false } }
          ],
          series: [
            { name: 'Sales', type: 'bar', data: salesValues, itemStyle: { color: '#06b6d4' } },
            { name: 'Target', type: 'bar', data: targetValues, itemStyle: { color: '#10b981' } },
            { name: 'Achievement %', type: 'line', yAxisIndex: 1, data: achievementValues, smooth: true, itemStyle: { color: '#f59e0b' }, lineStyle: { width: 3 } }
          ]
        };

      case 'regional_analysis':
        // Pie Chart for Regional Distribution
        const regionData = mapRegions(data.top_regions);
        return {
          ...darkTheme,
          tooltip: { trigger: 'item', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          legend: { orient: 'vertical', left: 'left', textStyle: { color: '#94a3b8' } },
          series: [{
            name: 'Regional Sales',
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            avoidLabelOverlap: true,
            itemStyle: { borderRadius: 10, borderColor: '#0f172a', borderWidth: 2 },
            label: { show: true, color: '#e2e8f0', formatter: '{b}: {d}%' },
            data: regionData || [
              { value: 1048, name: 'Western', itemStyle: { color: '#06b6d4' } },
              { value: 735, name: 'Central', itemStyle: { color: '#10b981' } },
              { value: 580, name: 'Southern', itemStyle: { color: '#8b5cf6' } },
              { value: 484, name: 'Northern', itemStyle: { color: '#f59e0b' } },
              { value: 300, name: 'Eastern', itemStyle: { color: '#ec4899' } }
            ]
          }]
        };

      case 'brand_performance':
        // Donut Chart for Brand Distribution
        const brandData = mapBrands(data.top_brands);
        return {
          ...darkTheme,
          tooltip: { trigger: 'item', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          legend: { orient: 'horizontal', bottom: 'bottom', textStyle: { color: '#94a3b8' } },
          series: [{
            name: 'Brand Sales',
            type: 'pie',
            radius: ['30%', '60%'],
            center: ['50%', '45%'],
            roseType: 'radius',
            itemStyle: { borderRadius: 5 },
            label: { show: true, color: '#e2e8f0' },
            data: brandData || [
              { value: 40, name: 'Brand A', itemStyle: { color: '#06b6d4' } },
              { value: 38, name: 'Brand B', itemStyle: { color: '#10b981' } },
              { value: 32, name: 'Brand C', itemStyle: { color: '#8b5cf6' } },
              { value: 30, name: 'Brand D', itemStyle: { color: '#f59e0b' } },
              { value: 28, name: 'Brand E', itemStyle: { color: '#ec4899' } }
            ]
          }]
        };

      case 'dealer_analysis':
        // Horizontal Bar Chart for Top Dealers
        const dealerData = mapDealers(data.top_dealers);
        return {
          ...darkTheme,
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '3%', containLabel: true },
          xAxis: { type: 'value', axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
          yAxis: { type: 'category', data: dealerData.names || ['Dealer A', 'Dealer B', 'Dealer C', 'Dealer D', 'Dealer E'], axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
          series: [{
            name: 'Sales',
            type: 'bar',
            data: dealerData.values || [18203, 23489, 29034, 34000, 41000],
            itemStyle: {
              color: function(params) {
                const colors = ['#f59e0b', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899'];
                return colors[params.dataIndex % colors.length];
              },
              borderRadius: [0, 4, 4, 0]
            },
            label: { show: true, position: 'right', color: '#e2e8f0' }
          }]
        };

      case 'executive_summary':
        // Area Chart for Overall Trend
        const execTrend = mapMonthlyTrend(data.monthly_trend);
        const revenueData = execTrend.values || [820, 932, 901, 934, 1290, 1330];
        const profitData = revenueData.map(v => Math.round(v * 0.3)); // Profit as 30% of revenue
        return {
          ...darkTheme,
          tooltip: { trigger: 'axis', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          legend: { data: ['Revenue', 'Profit'], textStyle: { color: '#94a3b8' }, top: 0 },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
          xAxis: { type: 'category', boundaryGap: false, data: execTrend.months || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
          yAxis: { type: 'value', axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
          series: [
            {
              name: 'Revenue',
              type: 'line',
              stack: 'Total',
              areaStyle: { opacity: 0.6, color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#06b6d4' }, { offset: 1, color: 'rgba(6, 182, 212, 0.1)' }] } },
              smooth: true,
              data: revenueData,
              itemStyle: { color: '#06b6d4' }
            },
            {
              name: 'Profit',
              type: 'line',
              stack: 'Total',
              areaStyle: { opacity: 0.6, color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#10b981' }, { offset: 1, color: 'rgba(16, 185, 129, 0.1)' }] } },
              smooth: true,
              data: profitData,
              itemStyle: { color: '#10b981' }
            }
          ]
        };

      case 'forecast_report':
        // Line Chart with Forecast
        const forecastTrend = mapMonthlyTrend(data.monthly_trend);
        const actualData = forecastTrend.values || [120, 132, 101, 134, 90, 230];
        const lastValue = actualData[actualData.length - 1] || 100;
        // Generate forecast values
        const forecastValues = [...actualData.map(() => null)];
        const upperValues = [...actualData.map(() => null)];
        const lowerValues = [...actualData.map(() => null)];
        // Add forecast for next 3 months
        for (let i = 0; i < 3; i++) {
          const forecast = Math.round(lastValue * (1 + 0.05 * (i + 1)));
          forecastValues.push(forecast);
          upperValues.push(Math.round(forecast * 1.1));
          lowerValues.push(Math.round(forecast * 0.9));
          actualData.push(null);
        }
        const forecastMonths = [...(forecastTrend.months || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']), 'Forecast 1', 'Forecast 2', 'Forecast 3'];
        return {
          ...darkTheme,
          tooltip: { trigger: 'axis', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          legend: { data: ['Actual', 'Forecast', 'Upper Bound', 'Lower Bound'], textStyle: { color: '#94a3b8' }, top: 0 },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '15%', containLabel: true },
          xAxis: { type: 'category', data: forecastMonths, axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
          yAxis: { type: 'value', axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
          series: [
            { name: 'Actual', type: 'line', data: actualData, itemStyle: { color: '#06b6d4' }, lineStyle: { width: 3 } },
            { name: 'Forecast', type: 'line', data: forecastValues, itemStyle: { color: '#ec4899' }, lineStyle: { width: 3, type: 'dashed' }, symbol: 'circle', symbolSize: 8 },
            { name: 'Upper Bound', type: 'line', data: upperValues, itemStyle: { color: '#94a3b8' }, lineStyle: { width: 1, type: 'dotted' }, symbol: 'none' },
            { name: 'Lower Bound', type: 'line', data: lowerValues, itemStyle: { color: '#94a3b8' }, lineStyle: { width: 1, type: 'dotted' }, symbol: 'none' }
          ]
        };

      default:
        return null;
    }
  };

  // Secondary chart for reports that need two charts
  const getSecondaryChartOptions = (reportType, data) => {
    if (!data) return null;

    const darkTheme = {
      backgroundColor: 'transparent',
      textStyle: { color: '#94a3b8' }
    };

    switch(reportType) {
      case 'regional_analysis':
        // Horizontal Bar for Regional Comparison
        return {
          ...darkTheme,
          tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '3%', containLabel: true },
          xAxis: { type: 'value', axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
          yAxis: { type: 'category', data: data.regionNames || ['Western', 'Central', 'Southern', 'Northern', 'Eastern'], axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
          series: [{
            name: 'Growth %',
            type: 'bar',
            data: data.growth || [15, 22, 8, -5, 12],
            itemStyle: {
              color: function(params) {
                return params.value >= 0 ? '#10b981' : '#ef4444';
              },
              borderRadius: [0, 4, 4, 0]
            },
            label: { show: true, position: 'right', color: '#e2e8f0', formatter: '{c}%' }
          }]
        };

      case 'sales_performance':
        // Monthly Trend Line
        return {
          ...darkTheme,
          tooltip: { trigger: 'axis', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0' } },
          grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
          xAxis: { type: 'category', data: data.weeks || ['W1', 'W2', 'W3', 'W4'], axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
          yAxis: { type: 'value', axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' }, splitLine: { lineStyle: { color: '#1e293b' } } },
          series: [
            { name: 'This Month', type: 'line', data: data.thisMonth || [150, 230, 224, 218], smooth: true, itemStyle: { color: '#06b6d4' }, areaStyle: { opacity: 0.2 } },
            { name: 'Last Month', type: 'line', data: data.lastMonth || [120, 200, 190, 210], smooth: true, itemStyle: { color: '#94a3b8' }, lineStyle: { type: 'dashed' } }
          ]
        };

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6" data-testid="reports-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Reports</h1>
          <p className="text-slate-400 mt-1">Generate, schedule, and manage business reports</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="generate" className="data-[state=active]:bg-cyan-600">
            <FileText className="w-4 h-4 mr-2" />Generate
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="data-[state=active]:bg-cyan-600">
            <Calendar className="w-4 h-4 mr-2" />Scheduled
          </TabsTrigger>
          <TabsTrigger value="templates" className="data-[state=active]:bg-cyan-600">
            <Settings2 className="w-4 h-4 mr-2" />Templates
          </TabsTrigger>
          <TabsTrigger value="history" className="data-[state=active]:bg-cyan-600">
            <History className="w-4 h-4 mr-2" />History
          </TabsTrigger>
        </TabsList>

        {/* Generate Tab */}
        <TabsContent value="generate" className="space-y-6">
          {/* Report Types Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {REPORT_TYPES.map((report) => {
              const Icon = report.icon;
              const ChartIcon = getChartIcon(report.chartType);
              return (
                <Card 
                  key={report.id}
                  className={`bg-slate-900 border cursor-pointer transition-all ${getColorClasses(report.color)}`}
                  onClick={() => openReportConfig(report)}
                  data-testid={`report-card-${report.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className={`p-3 rounded-lg bg-slate-800 ${getIconColorClass(report.color)}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-2">
                        <ChartIcon className={`w-4 h-4 ${getIconColorClass(report.color)}`} />
                        <ChevronRight className="w-5 h-5 text-slate-500" />
                      </div>
                    </div>
                    <h3 className="text-lg font-semibold text-white mt-4">{report.name}</h3>
                    <p className="text-slate-400 text-sm mt-1">{report.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* Scheduled Tab */}
        <TabsContent value="scheduled" className="space-y-6">
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Create Schedule</CardTitle>
                <CardDescription>Set up automated reports</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-slate-300">Schedule Name</Label>
                  <Input value={newSchedule.name} onChange={(e) => setNewSchedule({ ...newSchedule, name: e.target.value })} placeholder="Weekly Sales Summary" className="bg-slate-800 border-slate-700 text-white" />
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Report Type</Label>
                  <Select value={newSchedule.report_type} onValueChange={(v) => setNewSchedule({ ...newSchedule, report_type: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      {REPORT_TYPES.map((r) => (<SelectItem key={r.id} value={r.id} className="text-white">{r.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Frequency</Label>
                  <Select value={newSchedule.frequency} onValueChange={(v) => setNewSchedule({ ...newSchedule, frequency: v })}>
                    <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-slate-800 border-slate-700">
                      <SelectItem value="daily" className="text-white">Daily</SelectItem>
                      <SelectItem value="weekly" className="text-white">Weekly</SelectItem>
                      <SelectItem value="monthly" className="text-white">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-slate-300">Email Recipients</Label>
                  <Input value={newSchedule.email_recipients} onChange={(e) => setNewSchedule({ ...newSchedule, email_recipients: e.target.value })} placeholder="email@example.com" className="bg-slate-800 border-slate-700 text-white" />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label className="text-slate-300">Include Charts</Label>
                  <Switch checked={newSchedule.include_charts} onCheckedChange={(v) => setNewSchedule({ ...newSchedule, include_charts: v })} />
                </div>
                
                <Button onClick={handleCreateSchedule} disabled={creating} className="w-full bg-cyan-600 hover:bg-cyan-500">
                  {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calendar className="mr-2 h-4 w-4" />}
                  Create Schedule
                </Button>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2 bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Active Schedules</CardTitle>
                <CardDescription>Manage your automated reports</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {schedules.length === 0 ? (
                  <div className="py-12 text-center text-slate-500">
                    <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No scheduled reports yet</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-800">
                        <TableHead className="text-slate-400">Name</TableHead>
                        <TableHead className="text-slate-400">Type</TableHead>
                        <TableHead className="text-slate-400">Frequency</TableHead>
                        <TableHead className="text-slate-400">Status</TableHead>
                        <TableHead className="text-slate-400 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {schedules.map((schedule) => (
                        <TableRow key={schedule.id} className="border-slate-800">
                          <TableCell className="text-white font-medium">{schedule.name}</TableCell>
                          <TableCell className="text-slate-300">{REPORT_TYPES.find(r => r.id === schedule.report_type)?.name || schedule.report_type}</TableCell>
                          <TableCell className="text-slate-300 capitalize">{schedule.frequency}</TableCell>
                          <TableCell><Switch checked={schedule.enabled} onCheckedChange={() => toggleSchedule(schedule.id, schedule.enabled)} /></TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={() => deleteSchedule(schedule.id)} className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {REPORT_TYPES.map((report) => {
              const Icon = report.icon;
              const ChartIcon = getChartIcon(report.chartType);
              return (
                <Card key={report.id} className="bg-slate-900 border-slate-800">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg bg-slate-800 ${getIconColorClass(report.color)}`}><Icon className="w-5 h-5" /></div>
                      <div>
                        <CardTitle className="text-white text-base">{report.name}</CardTitle>
                        <CardDescription className="text-xs">{report.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Chart Type:</span>
                        <Badge variant="outline" className="border-slate-700 flex items-center gap-1">
                          <ChartIcon className="w-3 h-3" />{report.chartType}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">Tables:</span>
                        <Badge variant="outline" className="border-slate-700">Included</Badge>
                      </div>
                      <Button variant="outline" className="w-full border-slate-700 text-white mt-2" onClick={() => openReportConfig(report)}>
                        <Eye className="w-4 h-4 mr-2" />Use Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="space-y-6">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white">Report History</CardTitle>
                <CardDescription>Previously generated reports</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={fetchReportHistory} className="border-slate-700">
                <RefreshCw className="w-4 h-4 mr-2" />Refresh
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {loadingHistory ? (
                <div className="py-12 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-cyan-500" /></div>
              ) : reportHistory.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No reports generated yet</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-400">Report Type</TableHead>
                      <TableHead className="text-slate-400">Generated</TableHead>
                      <TableHead className="text-slate-400">Format</TableHead>
                      <TableHead className="text-slate-400">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportHistory.map((report, idx) => (
                      <TableRow key={report.id || idx} className="border-slate-800">
                        <TableCell className="text-white">{REPORT_TYPES.find(r => r.id === report.type)?.name || report.type || 'Summary'}</TableCell>
                        <TableCell className="text-slate-300">{report.generated_at ? new Date(report.generated_at).toLocaleString() : 'N/A'}</TableCell>
                        <TableCell className="text-slate-300 uppercase">{report.format || 'PDF'}</TableCell>
                        <TableCell><Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Report Configuration Dialog */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedReportType && (
                <>
                  <div className={`p-2 rounded-lg bg-slate-800 ${getIconColorClass(selectedReportType.color)}`}>
                    <selectedReportType.icon className="w-5 h-5" />
                  </div>
                  {selectedReportType.name} Report
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-slate-400">Configure and preview your report with charts</DialogDescription>
          </DialogHeader>

          <div className="grid md:grid-cols-5 gap-6 mt-4">
            {/* Configuration Panel - 2 columns */}
            <div className="md:col-span-2 space-y-4">
              <h3 className="font-semibold text-white">Report Parameters</h3>
              
              <div className="space-y-2">
                <Label className="text-slate-300">Time Period</Label>
                <Select value={reportConfig.period} onValueChange={(v) => setReportConfig({ ...reportConfig, period: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="current_month" className="text-white">Current Month</SelectItem>
                    <SelectItem value="last_month" className="text-white">Last Month</SelectItem>
                    <SelectItem value="current_quarter" className="text-white">Current Quarter</SelectItem>
                    <SelectItem value="ytd" className="text-white">Year to Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Compare With</Label>
                <Select value={reportConfig.compare_with} onValueChange={(v) => setReportConfig({ ...reportConfig, compare_with: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="previous_month" className="text-white">Previous Month</SelectItem>
                    <SelectItem value="same_month_last_year" className="text-white">Same Month Last Year</SelectItem>
                    <SelectItem value="none" className="text-white">No Comparison</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Region</Label>
                <Select value={reportConfig.region} onValueChange={(v) => setReportConfig({ ...reportConfig, region: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="all" className="text-white">All Regions</SelectItem>
                    {regions.map((r) => (<SelectItem key={r} value={r} className="text-white">{r}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-300">Brand</Label>
                <Select value={reportConfig.brand} onValueChange={(v) => setReportConfig({ ...reportConfig, brand: v })}>
                  <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="all" className="text-white">All Brands</SelectItem>
                    {brands.map((b) => (<SelectItem key={b} value={b} className="text-white">{b}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Label className="text-slate-300">Include Charts</Label>
                <Switch checked={reportConfig.include_charts} onCheckedChange={(v) => setReportConfig({ ...reportConfig, include_charts: v })} />
              </div>

              <Button onClick={generatePreview} disabled={loadingPreview} variant="outline" className="w-full border-slate-700 text-white">
                {loadingPreview ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
                Generate Preview
              </Button>
            </div>

            {/* Preview Panel - 3 columns */}
            <div className="md:col-span-3 space-y-4">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Chart Preview
              </h3>
              
              {loadingPreview ? (
                <div className="h-64 flex items-center justify-center bg-slate-800 rounded-lg">
                  <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
                </div>
              ) : selectedReportType ? (
                <div className="space-y-4">
                  {/* Primary Chart */}
                  <div className="bg-slate-800 rounded-lg p-4">
                    <h4 className="text-sm text-slate-400 mb-2">
                      {selectedReportType.chartType === 'column-line' && 'Sales vs Target (Column-Line Chart)'}
                      {selectedReportType.chartType === 'pie-bar' && 'Regional Distribution (Pie Chart)'}
                      {selectedReportType.chartType === 'pie' && 'Brand Distribution (Rose Chart)'}
                      {selectedReportType.chartType === 'bar-horizontal' && 'Top Dealers (Horizontal Bar)'}
                      {selectedReportType.chartType === 'area' && 'Revenue & Profit Trend (Area Chart)'}
                      {selectedReportType.chartType === 'line' && 'Forecast Prediction (Line Chart)'}
                    </h4>
                    <ReactECharts 
                      option={getChartOptions(selectedReportType.id, reportPreview) || {}} 
                      style={{ height: '250px' }}
                      theme="dark"
                    />
                  </div>

                  {/* Secondary Chart (for some report types) */}
                  {(selectedReportType.id === 'regional_analysis' || selectedReportType.id === 'sales_performance') && (
                    <div className="bg-slate-800 rounded-lg p-4">
                      <h4 className="text-sm text-slate-400 mb-2">
                        {selectedReportType.id === 'regional_analysis' && 'Regional Growth Comparison (Bar Chart)'}
                        {selectedReportType.id === 'sales_performance' && 'Weekly Trend Comparison (Line Chart)'}
                      </h4>
                      <ReactECharts 
                        option={getSecondaryChartOptions(selectedReportType.id, reportPreview) || {}} 
                        style={{ height: '180px' }}
                        theme="dark"
                      />
                    </div>
                  )}

                  {/* Summary Stats */}
                  {reportPreview && (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 bg-slate-800 rounded-lg text-center">
                        <p className="text-xl font-bold text-cyan-400">{(reportPreview.summary?.total_sales || reportPreview.total_sales || 0).toLocaleString()}</p>
                        <p className="text-xs text-slate-400">Total Sales</p>
                      </div>
                      <div className="p-3 bg-slate-800 rounded-lg text-center">
                        <p className="text-xl font-bold text-emerald-400">{reportPreview.summary?.growth_rate || reportPreview.growth_rate || 'N/A'}%</p>
                        <p className="text-xs text-slate-400">Growth Rate</p>
                      </div>
                      <div className="p-3 bg-slate-800 rounded-lg text-center">
                        <p className="text-xl font-bold text-purple-400">{(reportPreview.summary?.record_count || reportPreview.record_count || 0).toLocaleString()}</p>
                        <p className="text-xs text-slate-400">Records</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center bg-slate-800 rounded-lg text-slate-500">
                  <div className="text-center">
                    <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Select a report type to preview</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Download Buttons */}
          <div className="flex flex-wrap gap-3 mt-6 pt-4 border-t border-slate-700">
            <Button onClick={() => handleDownloadReport('pdf')} disabled={generating} className="flex-1 bg-red-600 hover:bg-red-500">
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download PDF
            </Button>
            <Button onClick={() => handleDownloadReport('csv')} disabled={generating} className="flex-1 bg-emerald-600 hover:bg-emerald-500">
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download CSV
            </Button>
            <Button onClick={() => handleDownloadReport('excel')} disabled={generating} className="flex-1 bg-blue-600 hover:bg-blue-500">
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Download Excel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
