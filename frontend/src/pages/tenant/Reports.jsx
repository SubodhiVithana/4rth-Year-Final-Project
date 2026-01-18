import { useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { 
  FileText, Download, FileSpreadsheet, Loader2, Eye, TrendingUp, Package, MapPin
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Reports() {
  const { tenantId } = useParams();
  const { t } = useI18n();
  
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState(null);
  const [downloading, setDownloading] = useState(null);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/reports/generate`, {
        tenant_id: tenantId,
        report_type: 'summary'
      });
      setReport(response.data);
      toast.success('Report generated successfully!');
    } catch (error) {
      toast.error('Failed to generate report');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (format) => {
    setDownloading(format);
    try {
      const response = await axios.get(
        `${API}/tenant/${tenantId}/reports/download/${format}`,
        { responseType: 'blob' }
      );
      
      const url = URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sales-report-${tenantId}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} downloaded successfully!`);
    } catch (error) {
      toast.error(`Failed to download ${format.toUpperCase()}`);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6" data-testid="reports-page">
      {/* Header */}
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-white uppercase">
          {t('reports')}
        </h1>
        <p className="text-neutral-400 mt-1">Generate and download sales reports</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Generate Report */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <FileText className="w-5 h-5 text-sky-500" />
              Generate Report
            </CardTitle>
            <CardDescription>Create a comprehensive sales report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-6 bg-neutral-800 rounded-sm text-center">
              <FileText className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
              <p className="text-neutral-400 mb-4">
                Generate a summary report with KPIs, charts, and sales data
              </p>
              <Button
                onClick={handleGenerateReport}
                disabled={generating}
                className="bg-sky-600 hover:bg-sky-500 font-bold uppercase tracking-wider"
                data-testid="generate-report-btn"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    {t('generateReport')}
                  </>
                )}
              </Button>
            </div>

            {/* Download Options */}
            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="border-white/20 text-white h-auto py-4 flex-col"
                onClick={() => handleDownload('pdf')}
                disabled={downloading === 'pdf'}
                data-testid="download-pdf-btn"
              >
                {downloading === 'pdf' ? (
                  <Loader2 className="w-8 h-8 mb-2 animate-spin" />
                ) : (
                  <FileText className="w-8 h-8 mb-2 text-red-500" />
                )}
                <span>{t('downloadPDF')}</span>
              </Button>
              <Button
                variant="outline"
                className="border-white/20 text-white h-auto py-4 flex-col"
                onClick={() => handleDownload('excel')}
                disabled={downloading === 'excel'}
                data-testid="download-excel-btn"
              >
                {downloading === 'excel' ? (
                  <Loader2 className="w-8 h-8 mb-2 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-8 h-8 mb-2 text-emerald-500" />
                )}
                <span>{t('downloadExcel')}</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Report Preview */}
        <Card className="bg-neutral-900/80 border-white/5">
          <CardHeader>
            <CardTitle className="font-heading text-lg flex items-center gap-2">
              <Eye className="w-5 h-5 text-orange-500" />
              {t('reportPreview')}
            </CardTitle>
            <CardDescription>
              {report ? `Generated: ${new Date(report.generated_at).toLocaleString()}` : 'Generate a report to see preview'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {report ? (
              <div className="space-y-4">
                {/* Company Info */}
                <div className="p-4 bg-neutral-800 rounded-sm border-l-4 border-sky-500">
                  <p className="text-neutral-400 text-xs uppercase">Company</p>
                  <p className="text-xl font-bold text-white">{report.company_name}</p>
                </div>

                {/* Summary KPIs */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                      <p className="text-neutral-400 text-xs uppercase">Total Sales</p>
                    </div>
                    <p className="text-2xl font-bold text-white">
                      LKR {(report.summary.total_sales / 1000000).toFixed(1)}M
                    </p>
                  </div>
                  <div className="p-4 bg-neutral-800 rounded-sm">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-sky-500" />
                      <p className="text-neutral-400 text-xs uppercase">Growth</p>
                    </div>
                    <p className="text-2xl font-bold text-emerald-500">
                      +{report.summary.growth}%
                    </p>
                  </div>
                </div>

                {/* Top Products */}
                <div className="p-4 bg-neutral-800 rounded-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Package className="w-4 h-4 text-purple-500" />
                    <p className="text-neutral-400 text-xs uppercase">Top Products</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {report.summary.top_products.map((product, i) => (
                      <Badge key={i} variant="outline" className="border-purple-500/50 text-purple-400">
                        {product}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Forecast Accuracy */}
                <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300">Forecast Accuracy</span>
                    <span className="text-2xl font-bold text-emerald-400">{report.summary.forecast_accuracy}%</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 mx-auto text-neutral-600 mb-4" />
                <p className="text-neutral-400">No report generated yet</p>
                <p className="text-neutral-500 text-sm mt-1">Click "Generate Report" to create one</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Report History (placeholder) */}
      <Card className="bg-neutral-900/80 border-white/5">
        <CardHeader>
          <CardTitle className="font-heading text-lg">Recent Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-neutral-500">Report history will appear here</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
