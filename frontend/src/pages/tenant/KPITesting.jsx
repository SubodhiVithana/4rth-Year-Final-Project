import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { TestTube, Loader2, CheckCircle, XCircle, AlertCircle, Download } from 'lucide-react';
import { toast } from 'sonner';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function KPITesting() {
  const { tenantId } = useParams();
  
  const [filters, setFilters] = useState(null);
  const [groupAField, setGroupAField] = useState('Region');
  const [groupAValue, setGroupAValue] = useState('');
  const [groupBField, setGroupBField] = useState('Region');
  const [groupBValue, setGroupBValue] = useState('');
  const [metric, setMetric] = useState('Net_Sales_Qty');
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState(null);

  useEffect(() => {
    fetchFilters();
  }, [tenantId]);

  const fetchFilters = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/filters`);
      setFilters(response.data);
    } catch (error) {
      console.error('Failed to fetch filters');
    }
  };

  const handleTest = async () => {
    if (!groupAValue || !groupBValue) {
      toast.error('Please select both groups');
      return;
    }
    if (groupAValue === groupBValue && groupAField === groupBField) {
      toast.error('Groups must be different');
      return;
    }

    setTesting(true);
    try {
      const params = new URLSearchParams({
        group_a_field: groupAField,
        group_a_value: groupAValue,
        group_b_field: groupBField,
        group_b_value: groupBValue,
        metric
      });
      const response = await axios.post(`${API}/tenant/${tenantId}/ab-test?${params}`);
      setResults(response.data);
      toast.success('Test completed!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Test failed');
    } finally {
      setTesting(false);
    }
  };

  const getFieldOptions = (field) => {
    if (!filters) return [];
    switch (field) {
      case 'Region': return filters.regions || [];
      case 'Brand': return filters.brands || [];
      case 'Zone': return filters.zones || [];
      case 'Itemcode': return filters.itemcodes || [];
      case 'ItemName': return filters.itemnames || [];
      case 'Dealcode': return filters.dealcodes || [];
      case 'Debname': return filters.debnames || [];
      default: return [];
    }
  };

  const downloadResults = () => {
    if (!results) return;
    const content = JSON.stringify(results, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ab_test_results.json';
    a.click();
    toast.success('Downloaded results');
  };

  return (
    <div className="space-y-6" data-testid="kpi-testing-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">KPI & A/B Testing</h1>
          <p className="text-slate-400 mt-1">Statistical comparison using T-Test & Cohen's d</p>
        </div>
        {results && (
          <Button variant="outline" className="border-slate-700 text-white" onClick={downloadResults}>
            <Download className="w-4 h-4 mr-2" />Download Results
          </Button>
        )}
      </div>

      {/* Test Configuration */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Group A */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-cyan-400">Group A</CardTitle>
            <CardDescription>First comparison group</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={groupAField} onValueChange={(v) => { setGroupAField(v); setGroupAValue(''); }}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Select field" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="Region" className="text-white">Region</SelectItem>
                <SelectItem value="Brand" className="text-white">Brand</SelectItem>
                <SelectItem value="Zone" className="text-white">Zone</SelectItem>
                <SelectItem value="Itemcode" className="text-white">Item Code</SelectItem>
                <SelectItem value="ItemName" className="text-white">Product Name</SelectItem>
                <SelectItem value="Dealcode" className="text-white">Dealer Code</SelectItem>
                <SelectItem value="Debname" className="text-white">Dealer Name</SelectItem>
              </SelectContent>
            </Select>
            <Select value={groupAValue} onValueChange={setGroupAValue}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Select value" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                {getFieldOptions(groupAField).map(opt => (
                  <SelectItem key={opt} value={opt} className="text-white">{opt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Group B */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-emerald-400">Group B</CardTitle>
            <CardDescription>Second comparison group</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={groupBField} onValueChange={(v) => { setGroupBField(v); setGroupBValue(''); }}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Select field" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="Region" className="text-white">Region</SelectItem>
                <SelectItem value="Brand" className="text-white">Brand</SelectItem>
                <SelectItem value="Zone" className="text-white">Zone</SelectItem>
                <SelectItem value="Itemcode" className="text-white">Item Code</SelectItem>
                <SelectItem value="ItemName" className="text-white">Product Name</SelectItem>
                <SelectItem value="Dealcode" className="text-white">Dealer Code</SelectItem>
                <SelectItem value="Debname" className="text-white">Dealer Name</SelectItem>
              </SelectContent>
            </Select>
            <Select value={groupBValue} onValueChange={setGroupBValue}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Select value" />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                {getFieldOptions(groupBField).map(opt => (
                  <SelectItem key={opt} value={opt} className="text-white">{opt}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Metric */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-white">Metric</CardTitle>
            <CardDescription>What to compare</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={metric} onValueChange={setMetric}>
              <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                <SelectItem value="Net_Sales_Qty" className="text-white">Net Sales Quantity</SelectItem>
                <SelectItem value="Sales_Qty" className="text-white">Sales Quantity</SelectItem>
                <SelectItem value="Returns_Q" className="text-white">Returns Quantity</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>

      <Button
        onClick={handleTest}
        disabled={testing || !groupAValue || !groupBValue}
        className="w-full bg-purple-600 hover:bg-purple-500 font-semibold py-5"
        data-testid="run-test-btn"
      >
        {testing ? (
          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Running Test...</>
        ) : (
          <><TestTube className="mr-2 h-4 w-4" />Run A/B Test</>
        )}
      </Button>

      {/* Results */}
      {results && (
        <>
          {/* Group Stats */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="bg-gradient-to-br from-cyan-900/50 to-slate-900 border-cyan-500/30">
              <CardHeader>
                <CardTitle className="text-cyan-400">Group A: {results.group_a.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-slate-400 text-sm">Count</p>
                    <p className="text-2xl font-bold text-white">{results.group_a.count}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Mean</p>
                    <p className="text-2xl font-bold text-white">{results.group_a.mean.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Std Dev</p>
                    <p className="text-2xl font-bold text-white">{results.group_a.std.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30">
              <CardHeader>
                <CardTitle className="text-emerald-400">Group B: {results.group_b.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-slate-400 text-sm">Count</p>
                    <p className="text-2xl font-bold text-white">{results.group_b.count}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Mean</p>
                    <p className="text-2xl font-bold text-white">{results.group_b.mean.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-sm">Std Dev</p>
                    <p className="text-2xl font-bold text-white">{results.group_b.std.toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Test Results */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Statistical Test Results</CardTitle>
              <CardDescription>T-Test & Cohen's d Effect Size</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-4 gap-6">
                <div className="p-6 bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400 mb-2">T-Statistic</p>
                  <p className="text-3xl font-bold text-white font-mono">
                    {results.test_results.t_statistic.toFixed(3)}
                  </p>
                </div>
                <div className="p-6 bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400 mb-2">P-Value</p>
                  <p className={`text-3xl font-bold font-mono ${results.test_results.p_value < 0.05 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {results.test_results.p_value.toFixed(6)}
                  </p>
                </div>
                <div className="p-6 bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400 mb-2">Cohen's d</p>
                  <p className="text-3xl font-bold text-white font-mono">
                    {results.test_results.cohens_d.toFixed(3)}
                  </p>
                </div>
                <div className="p-6 bg-slate-800 rounded-xl text-center">
                  <p className="text-slate-400 mb-2">Effect Size</p>
                  <p className={`text-3xl font-bold capitalize ${
                    results.test_results.effect_size === 'large' ? 'text-red-500' :
                    results.test_results.effect_size === 'medium' ? 'text-amber-500' : 'text-emerald-500'
                  }`}>
                    {results.test_results.effect_size}
                  </p>
                </div>
              </div>

              {/* Interpretation */}
              <Alert className={`mt-6 ${results.test_results.significant ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-amber-950/30 border-amber-500/30'}`}>
                {results.test_results.significant ? (
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-amber-500" />
                )}
                <AlertDescription className={results.test_results.significant ? 'text-emerald-300' : 'text-amber-300'}>
                  {results.interpretation}
                </AlertDescription>
              </Alert>

              {/* Explanation */}
              <div className="mt-6 p-4 bg-slate-800 rounded-lg">
                <h4 className="text-white font-medium mb-3">Understanding the Results</h4>
                <div className="space-y-2 text-sm text-slate-400">
                  <p><strong className="text-white">T-Test:</strong> Determines if the difference between group means is statistically significant (p &lt; 0.05).</p>
                  <p><strong className="text-white">Cohen's d:</strong> Measures the magnitude of the effect - how "big" the difference is.</p>
                  <p><strong className="text-white">Effect Size:</strong> Small (&lt;0.2), Medium (0.2-0.8), Large (&gt;0.8) - indicates practical significance.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
