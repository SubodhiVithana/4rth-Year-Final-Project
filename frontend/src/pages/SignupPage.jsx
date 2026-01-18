import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Separator } from '../components/ui/separator';
import { Building2, User, Key, Loader2, AlertTriangle, Download, Copy, Check, TrendingUp, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const industries = [
  'Electronics Manufacturing',
  'Machinery & Equipment',
  'Textiles & Apparel',
  'Chemical Processing',
  'Automotive Parts',
  'Food & Beverage',
  'Pharmaceuticals',
  'Other'
];

const regions = [
  'Western Province',
  'Central Province',
  'Southern Province',
  'Northern Province',
  'Eastern Province',
  'North Western Province',
  'North Central Province',
  'Uva Province',
  'Sabaragamuwa Province'
];

export default function SignupPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  
  const [formData, setFormData] = useState({
    company_name: '',
    registration_no: '',
    industry: '',
    region: '',
    admin_name: '',
    admin_email: ''
  });
  const [loading, setLoading] = useState(false);
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [privateKey, setPrivateKey] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [copied, setCopied] = useState(false);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate
    const requiredFields = ['company_name', 'registration_no', 'industry', 'region', 'admin_name', 'admin_email'];
    const missing = requiredFields.filter(f => !formData[f]);
    if (missing.length > 0) {
      toast.error('Please fill all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/signup`, formData);
      setPrivateKey(response.data.private_key);
      setTenantId(response.data.tenant.id);
      setShowKeyDialog(true);
      toast.success('Workspace created successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create workspace');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(privateKey);
    setCopied(true);
    toast.success('Private key copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadKey = () => {
    const content = `B2B Intellica Private Key
========================
Company: ${formData.company_name}
Tenant ID: ${tenantId}
Email: ${formData.admin_email}
Private Key: ${privateKey}

IMPORTANT: Keep this file secure. This key cannot be recovered if lost.
Generated: ${new Date().toISOString()}
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `b2b-intellica-key-${formData.company_name.toLowerCase().replace(/\s+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Key file downloaded');
  };

  const handleContinue = () => {
    setShowKeyDialog(false);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-neutral-950 py-12 px-6 grid-pattern" data-testid="signup-page">
      <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-transparent" />
      
      <div className="max-w-2xl mx-auto relative z-10">
        {/* Back to home */}
        <Link 
          to="/" 
          className="inline-flex items-center text-neutral-400 hover:text-white mb-8 transition-colors"
          data-testid="back-home-link"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to home
        </Link>

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-sky-600 rounded-sm flex items-center justify-center">
            <TrendingUp className="w-7 h-7" />
          </div>
          <span className="font-heading text-3xl font-bold tracking-tight uppercase text-white">
            B2B Intellica
          </span>
        </div>

        <Card className="bg-neutral-900/80 border-white/10 backdrop-blur-md">
          <CardHeader>
            <CardTitle className="font-heading text-2xl font-bold tracking-tight flex items-center gap-2">
              <Building2 className="w-6 h-6 text-sky-500" />
              {t('createWorkspace')}
            </CardTitle>
            <CardDescription className="text-neutral-400">
              Set up your secure, isolated business intelligence workspace
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Company Information */}
              <div className="space-y-4">
                <h3 className="font-heading text-lg font-semibold text-sky-500 uppercase tracking-wider">
                  {t('companyInfo')}
                </h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company_name" className="text-neutral-300">{t('companyName')} *</Label>
                    <Input
                      id="company_name"
                      value={formData.company_name}
                      onChange={(e) => handleChange('company_name', e.target.value)}
                      placeholder="ABC Manufacturing Ltd"
                      className="bg-black/50 border-white/10 focus:border-sky-500 text-white"
                      required
                      data-testid="company-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registration_no" className="text-neutral-300">{t('registrationNo')} *</Label>
                    <Input
                      id="registration_no"
                      value={formData.registration_no}
                      onChange={(e) => handleChange('registration_no', e.target.value)}
                      placeholder="PV12345"
                      className="bg-black/50 border-white/10 focus:border-sky-500 text-white"
                      required
                      data-testid="registration-no-input"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-neutral-300">{t('industry')} *</Label>
                    <Select value={formData.industry} onValueChange={(v) => handleChange('industry', v)}>
                      <SelectTrigger className="bg-black/50 border-white/10 text-white" data-testid="industry-select">
                        <SelectValue placeholder="Select industry" />
                      </SelectTrigger>
                      <SelectContent className="bg-neutral-900 border-white/10">
                        {industries.map(ind => (
                          <SelectItem key={ind} value={ind} className="text-white hover:bg-white/10">
                            {ind}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-neutral-300">{t('region')} *</Label>
                    <Select value={formData.region} onValueChange={(v) => handleChange('region', v)}>
                      <SelectTrigger className="bg-black/50 border-white/10 text-white" data-testid="region-select">
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                      <SelectContent className="bg-neutral-900 border-white/10">
                        {regions.map(reg => (
                          <SelectItem key={reg} value={reg} className="text-white hover:bg-white/10">
                            {reg}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator className="bg-white/10" />

              {/* Admin Account */}
              <div className="space-y-4">
                <h3 className="font-heading text-lg font-semibold text-orange-500 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-5 h-5" />
                  {t('adminAccount')}
                </h3>
                
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="admin_name" className="text-neutral-300">{t('adminName')} *</Label>
                    <Input
                      id="admin_name"
                      value={formData.admin_name}
                      onChange={(e) => handleChange('admin_name', e.target.value)}
                      placeholder="John Silva"
                      className="bg-black/50 border-white/10 focus:border-sky-500 text-white"
                      required
                      data-testid="admin-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admin_email" className="text-neutral-300">{t('adminEmail')} *</Label>
                    <Input
                      id="admin_email"
                      type="email"
                      value={formData.admin_email}
                      onChange={(e) => handleChange('admin_email', e.target.value)}
                      placeholder="john@abc-mfg.com"
                      className="bg-black/50 border-white/10 focus:border-sky-500 text-white"
                      required
                      data-testid="admin-email-input"
                    />
                  </div>
                </div>
              </div>

              {/* Key Warning */}
              <Alert className="bg-orange-950/30 border-orange-500/30">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <AlertDescription className="text-orange-200 text-sm">
                  <Key className="inline w-4 h-4 mr-1" />
                  {t('keyWarning')}
                </AlertDescription>
              </Alert>

              <Button 
                type="submit"
                className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider py-6"
                disabled={loading}
                data-testid="create-workspace-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Workspace...
                  </>
                ) : (
                  <>
                    <Building2 className="mr-2 h-4 w-4" />
                    {t('createWorkspaceBtn')}
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <span className="text-neutral-400">Already have an account? </span>
              <Link to="/login" className="text-sky-500 hover:text-sky-400 transition-colors">
                Log in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Private Key Dialog */}
      <Dialog open={showKeyDialog} onOpenChange={() => {}}>
        <DialogContent className="bg-neutral-900 border-white/10 sm:max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2 text-emerald-500">
              <Check className="w-5 h-5" />
              Workspace Created Successfully!
            </DialogTitle>
            <DialogDescription className="text-neutral-400">
              Your private key has been generated. Save it securely - you'll need it to log in.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 bg-neutral-800 rounded-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-neutral-500 uppercase tracking-wider">Tenant ID</span>
                <span className="font-mono text-sm text-neutral-300">{tenantId}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-neutral-300 flex items-center gap-2">
                <Key className="w-4 h-4 text-orange-500" />
                Your Private Key
              </Label>
              <div className="p-4 bg-black/50 border border-orange-500/30 rounded-sm font-mono text-sm text-orange-300 break-all">
                {privateKey}
              </div>
            </div>

            <Alert className="bg-red-950/30 border-red-500/30">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-200 text-sm">
                <strong>IMPORTANT:</strong> This key will NOT be shown again. We do not store it. If lost, you must go through key recovery.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="flex-1 border-white/20 text-white"
                onClick={handleCopyKey}
                data-testid="copy-key-btn"
              >
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Key'}
              </Button>
              <Button 
                variant="outline"
                className="flex-1 border-white/20 text-white"
                onClick={handleDownloadKey}
                data-testid="download-key-btn"
              >
                <Download className="mr-2 h-4 w-4" />
                Download Key
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button 
              onClick={handleContinue}
              className="w-full bg-sky-600 hover:bg-sky-500"
              data-testid="continue-to-login-btn"
            >
              I've Saved My Key - Continue to Login
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
