import { useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Slider } from '../../components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Boxes, Zap, Loader2, Download, AlertCircle, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ComboEngine() {
  const { tenantId } = useParams();
  
  const [algorithm, setAlgorithm] = useState('apriori');
  const [minSupport, setMinSupport] = useState(5);
  const [minConfidence, setMinConfidence] = useState(50);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);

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

  return (
    <div className="space-y-6" data-testid="combo-engine-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Combo Engine</h1>
          <p className="text-slate-400 mt-1">Discover product bundles using association rules</p>
        </div>
        {results?.rules?.length > 0 && (
          <div className="flex gap-2">
            <Button variant="outline" className="border-slate-700 text-white" onClick={downloadCSV}>
              <Download className="w-4 h-4 mr-2" />Download CSV
            </Button>
          </div>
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
            <p className="text-slate-500 text-sm mt-2">
              {algorithm === 'apriori' 
                ? 'Classic algorithm, generates candidate itemsets' 
                : 'Faster algorithm using FP-tree structure'}
            </p>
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
            <p className="text-slate-500 text-sm mt-2">
              Items must appear in at least {minSupport}% of transactions
            </p>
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
            <p className="text-slate-500 text-sm mt-2">
              Rules must have at least {minConfidence}% confidence
            </p>
          </CardContent>
        </Card>
      </div>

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
                No rules found with current thresholds. Try lowering minimum support or confidence.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              {/* Top Bundles */}
              <div className="grid md:grid-cols-3 gap-4">
                {results.rules.slice(0, 3).map((rule, i) => (
                  <Card key={i} className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30">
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
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Full Table */}
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">All Association Rules</CardTitle>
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
                        <TableRow key={i} className="border-slate-800">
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
    </div>
  );
}
