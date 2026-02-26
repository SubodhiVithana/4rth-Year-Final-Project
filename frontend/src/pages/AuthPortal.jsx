import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Shield, Key, Loader2, Building2, User, Mail, ArrowLeft, Download, AlertCircle, CheckCircle, Lock, Globe, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../lib/auth';
import { useI18n, languageNames } from '../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function AuthPortal() {
  const navigate = useNavigate();
  const { login, generateProof } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginRegNo, setLoginRegNo] = useState('');
  const [loginRegNoLoading, setLoginRegNoLoading] = useState(false);
  const [loginRegNoFound, setLoginRegNoFound] = useState(false);
  const [privateKey, setPrivateKey] = useState('');
  const [challenge, setChallenge] = useState('');
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginStep, setLoginStep] = useState('credentials');
  
  // Signup state
  const [signupData, setSignupData] = useState({
    company_name: '',
    industry: '',
    region: '',
    admin_name: '',
    admin_email: ''
  });
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupResult, setSignupResult] = useState(null);
  const [showSignupSuccess, setShowSignupSuccess] = useState(false);
  
  // Recovery state
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryOtp, setRecoveryOtp] = useState('');
  const [recoveryStep, setRecoveryStep] = useState('email');
  const [recoveryRegNo, setRecoveryRegNo] = useState('');
  const [recoveryResult, setRecoveryResult] = useState(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  // Industries and regions
  const industries = ['Electronics Manufacturing', 'Textiles & Apparel', 'Food & Beverages', 'Chemicals', 'Automotive', 'Machinery', 'Pharmaceuticals', 'Other'];
  const regions = ['Western', 'Central', 'Southern', 'Northern', 'Eastern', 'North Western', 'North Central', 'Uva', 'Sabaragamuwa'];

  // ============ LOGIN HANDLERS ============
  
  // Look up registration number by email
  const handleLookupRegNo = async () => {
    if (!loginEmail) {
      toast.error('Please enter your email first');
      return;
    }

    setLoginRegNoLoading(true);
    setLoginRegNo('');
    setLoginRegNoFound(false);

    try {
      const response = await axios.post(`${API}/auth/lookup-regno`, { email: loginEmail });
      setLoginRegNo(response.data.registration_no);
      setLoginRegNoFound(true);
      toast.success('Registration number found!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Email not found in our records');
      setLoginRegNoFound(false);
    } finally {
      setLoginRegNoLoading(false);
    }
  };

  const handleGetChallenge = async (e) => {
    e.preventDefault();
    if (!loginEmail || !loginRegNo) {
      toast.error('Please enter email and look up your registration number');
      return;
    }

    setLoginLoading(true);
    try {
      const response = await axios.post(`${API}/auth/challenge`, {
        email: loginEmail,
        registration_no: loginRegNo
      });
      setChallenge(response.data.challenge);
      setShowKeyDialog(true);
      toast.success('Challenge received. Enter your private key.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to get challenge');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleProveIdentity = async () => {
    if (!privateKey) {
      toast.error('Please enter your private key');
      return;
    }

    setLoginLoading(true);
    setLoginStep('proving');
    
    try {
      const proof = generateProof(challenge, privateKey);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const response = await axios.post(`${API}/auth/verify`, {
        email: loginEmail,
        registration_no: loginRegNo,
        challenge,
        proof
      });

      await login(response.data);
      toast.success('Login successful!');
      setShowKeyDialog(false);
      navigate('/network-hub');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
      setLoginStep('credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  // ============ SIGNUP HANDLERS ============
  const handleSignup = async (e) => {
    e.preventDefault();
    
    if (!signupData.company_name || !signupData.industry || !signupData.region || !signupData.admin_name || !signupData.admin_email) {
      toast.error('Please fill all required fields');
      return;
    }

    setSignupLoading(true);
    try {
      // Call the PDF download endpoint directly - it creates the user and returns PDF
      const response = await axios.post(`${API}/auth/signup/download-credentials`, signupData, {
        responseType: 'blob'
      });
      
      // Get registration number from response headers or filename
      const contentDisposition = response.headers['content-disposition'];
      const filenameMatch = contentDisposition?.match(/filename=(.+\.pdf)/);
      const filename = filenameMatch ? filenameMatch[1] : 'B2B_Intellica_Credentials.pdf';
      
      // Create download link for PDF
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('Workspace created! PDF credentials downloaded.');
      
      // Show success message and redirect to login
      setShowSignupSuccess(true);
      setSignupResult({ 
        pdfDownloaded: true,
        message: 'Your credentials PDF has been downloaded. Please save it securely and use it to log in.'
      });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Signup failed');
    } finally {
      setSignupLoading(false);
    }
  };

  const downloadPrivateKey = (privateKey, regNo, email) => {
    const content = `B2B INTELLICA - PRIVATE KEY
============================

Company Registration No: ${regNo}
Email: ${email}
Generated: ${new Date().toISOString()}

YOUR PRIVATE KEY:
${privateKey}

⚠️ IMPORTANT:
- Keep this file secure and private
- This key is required to log in
- We cannot recover this key if lost
- Do not share this key with anyone

============================
B2B Intellica - Privacy-Preserving BI Platform`;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `b2b-intellica-key-${regNo}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Private key downloaded');
  };

  // ============ RECOVERY HANDLERS ============
  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!recoveryEmail) {
      toast.error('Please enter your email');
      return;
    }

    setRecoveryLoading(true);
    try {
      const response = await axios.post(`${API}/auth/recover/send-otp`, {
        email: recoveryEmail
      });
      setRecoveryRegNo(response.data.registration_no);
      setRecoveryStep('otp');
      toast.success(`OTP sent to your email! For demo: ${response.data.otp_for_demo}`);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!recoveryOtp) {
      toast.error('Please enter OTP');
      return;
    }

    setRecoveryLoading(true);
    try {
      const response = await axios.post(`${API}/auth/recover/verify-otp`, {
        email: recoveryEmail,
        otp: recoveryOtp
      });
      setRecoveryResult(response.data);
      setRecoveryStep('success');
      toast.success('New private key generated!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'OTP verification failed');
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex" data-testid="auth-portal">
      {/* Left side - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Back to home */}
          <Link 
            to="/" 
            className="inline-flex items-center text-slate-400 hover:text-white mb-6 transition-colors"
            data-testid="back-home-link"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to home
          </Link>

          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <img 
              src="https://customer-assets.emergentagent.com/job_1e517678-33c0-4eb3-8a3b-3ca4dfedcd5f/artifacts/q7a98jzc_WhatsApp%20Image%202026-02-26%20at%2010.11.02.jpeg" 
              alt="B2B Intellica" 
              className="w-12 h-12 rounded-lg object-contain bg-white p-1"
            />
            <span className="font-bold text-2xl text-white tracking-tight">
              B2B Intellica
            </span>
          </div>

          <Tabs defaultValue="login" className="space-y-6">
            <TabsList className="grid grid-cols-3 bg-slate-900 border border-slate-800">
              <TabsTrigger value="login" className="data-[state=active]:bg-cyan-600" data-testid="login-tab">
                {t('login')}
              </TabsTrigger>
              <TabsTrigger value="signup" className="data-[state=active]:bg-cyan-600" data-testid="signup-tab">
                {t('signup')}
              </TabsTrigger>
              <TabsTrigger value="recovery" className="data-[state=active]:bg-cyan-600" data-testid="recovery-tab">
                Recovery
              </TabsTrigger>
            </TabsList>

            {/* LOGIN TAB */}
            <TabsContent value="login">
              <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-md">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-xl font-bold flex items-center gap-2 text-white">
                    <Shield className="w-5 h-5 text-cyan-500" />
                    {t('secureLogin')}
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    {t('zkpAuth')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleGetChallenge} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-slate-300">{t('email')}</Label>
                      <div className="flex gap-2">
                        <Input
                          id="email"
                          type="email"
                          value={loginEmail}
                          onChange={(e) => {
                            setLoginEmail(e.target.value);
                            setLoginRegNo('');
                            setLoginRegNoFound(false);
                          }}
                          placeholder="admin@company.com"
                          className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 flex-1"
                          required
                          data-testid="login-email"
                        />
                        <Button 
                          type="button"
                          onClick={handleLookupRegNo}
                          disabled={loginRegNoLoading || !loginEmail}
                          className="bg-slate-700 hover:bg-slate-600 px-3"
                        >
                          {loginRegNoLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Search className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <p className="text-slate-500 text-xs">Enter email and click search to find your registration number</p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="regNo" className="text-slate-300">Registration Number</Label>
                      <Input
                        id="regNo"
                        type="text"
                        value={loginRegNo}
                        readOnly
                        disabled
                        placeholder="Auto-filled after email lookup"
                        className="bg-slate-800 border-slate-700 text-cyan-400 placeholder:text-slate-500 font-mono cursor-not-allowed"
                        data-testid="login-regno"
                      />
                      {loginRegNoFound && (
                        <p className="text-emerald-400 text-xs flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Registration number found
                        </p>
                      )}
                    </div>

                    <Alert className="bg-cyan-950/30 border-cyan-500/30">
                      <Lock className="h-4 w-4 text-cyan-500" />
                      <AlertDescription className="text-cyan-200 text-sm">
                        {t('noPasswordNote')}
                      </AlertDescription>
                    </Alert>

                    <Button 
                      type="submit"
                      className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-5"
                      disabled={loginLoading || !loginRegNoFound}
                      data-testid="login-btn"
                    >
                      {loginLoading ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Getting Challenge...</>
                      ) : (
                        <><Key className="mr-2 h-4 w-4" />{t('proveIdentity')}</>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* SIGNUP TAB */}
            <TabsContent value="signup">
              <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-md">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-xl font-bold flex items-center gap-2 text-white">
                    <Building2 className="w-5 h-5 text-cyan-500" />
                    {t('createWorkspace')}
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Registration number will be auto-generated
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSignup} className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300">{t('companyName')}</Label>
                      <Input
                        value={signupData.company_name}
                        onChange={(e) => setSignupData({...signupData, company_name: e.target.value})}
                        placeholder="ABC Manufacturing Ltd"
                        className="bg-slate-800 border-slate-700 text-white"
                        required
                        data-testid="signup-company"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">{t('industry')}</Label>
                        <Select value={signupData.industry} onValueChange={(v) => setSignupData({...signupData, industry: v})}>
                          <SelectTrigger className="bg-slate-800 border-slate-700 text-white" data-testid="signup-industry">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-800 border-slate-700">
                            {industries.map(ind => (
                              <SelectItem key={ind} value={ind} className="text-white hover:bg-slate-700">{ind}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">{t('region')}</Label>
                        <Select value={signupData.region} onValueChange={(v) => setSignupData({...signupData, region: v})}>
                          <SelectTrigger className="bg-slate-800 border-slate-700 text-white" data-testid="signup-region">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent className="bg-slate-800 border-slate-700">
                            {regions.map(reg => (
                              <SelectItem key={reg} value={reg} className="text-white hover:bg-slate-700">{reg}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">{t('adminName')}</Label>
                      <Input
                        value={signupData.admin_name}
                        onChange={(e) => setSignupData({...signupData, admin_name: e.target.value})}
                        placeholder="John Doe"
                        className="bg-slate-800 border-slate-700 text-white"
                        required
                        data-testid="signup-name"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label className="text-slate-300">{t('adminEmail')}</Label>
                      <Input
                        type="email"
                        value={signupData.admin_email}
                        onChange={(e) => setSignupData({...signupData, admin_email: e.target.value})}
                        placeholder="admin@company.com"
                        className="bg-slate-800 border-slate-700 text-white"
                        required
                        data-testid="signup-email"
                      />
                    </div>

                    <Alert className="bg-amber-950/30 border-amber-500/30">
                      <AlertCircle className="h-4 w-4 text-amber-500" />
                      <AlertDescription className="text-amber-200 text-sm">
                        {t('keyWarning')}
                      </AlertDescription>
                    </Alert>

                    <Button 
                      type="submit"
                      className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-5"
                      disabled={signupLoading}
                      data-testid="signup-btn"
                    >
                      {signupLoading ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Creating...</>
                      ) : (
                        <><Building2 className="mr-2 h-4 w-4" />{t('createWorkspaceBtn')}</>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* RECOVERY TAB */}
            <TabsContent value="recovery">
              <Card className="bg-slate-900/80 border-slate-800 backdrop-blur-md">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-xl font-bold flex items-center gap-2 text-white">
                    <Key className="w-5 h-5 text-cyan-500" />
                    {t('recoverAccess')}
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    {t('recoverSubtitle')}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {recoveryStep === 'email' && (
                    <form onSubmit={handleSendOTP} className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-slate-300">Registered Email</Label>
                        <Input
                          type="email"
                          value={recoveryEmail}
                          onChange={(e) => setRecoveryEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="bg-slate-800 border-slate-700 text-white"
                          required
                          data-testid="recovery-email"
                        />
                      </div>

                      <Alert className="bg-slate-800 border-slate-700">
                        <Mail className="h-4 w-4 text-slate-400" />
                        <AlertDescription className="text-slate-300 text-sm">
                          OTP will be sent only to the email registered during signup.
                        </AlertDescription>
                      </Alert>

                      <Button 
                        type="submit"
                        className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-5"
                        disabled={recoveryLoading}
                        data-testid="send-otp-btn"
                      >
                        {recoveryLoading ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Sending...</>
                        ) : (
                          <><Mail className="mr-2 h-4 w-4" />{t('sendOTP')}</>
                        )}
                      </Button>
                    </form>
                  )}

                  {recoveryStep === 'otp' && (
                    <form onSubmit={handleVerifyOTP} className="space-y-4">
                      <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
                        <p className="text-slate-400 text-xs uppercase mb-1">Your Registration Number</p>
                        <p className="text-cyan-400 font-mono text-lg">{recoveryRegNo}</p>
                        <p className="text-slate-500 text-xs mt-1">This is auto-generated and cannot be changed</p>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-slate-300">Enter OTP</Label>
                        <Input
                          value={recoveryOtp}
                          onChange={(e) => setRecoveryOtp(e.target.value)}
                          placeholder="Enter 6-digit OTP"
                          className="bg-slate-800 border-slate-700 text-white text-center text-xl tracking-widest"
                          maxLength={6}
                          required
                          data-testid="recovery-otp"
                        />
                      </div>

                      <Button 
                        type="submit"
                        className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-5"
                        disabled={recoveryLoading}
                        data-testid="verify-otp-btn"
                      >
                        {recoveryLoading ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Verifying...</>
                        ) : (
                          <><CheckCircle className="mr-2 h-4 w-4" />{t('verifyOTP')}</>
                        )}
                      </Button>
                    </form>
                  )}

                  {recoveryStep === 'success' && recoveryResult && (
                    <div className="space-y-4">
                      <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle className="w-5 h-5 text-emerald-500" />
                          <p className="text-emerald-300 font-semibold">New Key Generated!</p>
                        </div>
                        <p className="text-slate-400 text-sm">Download your new private key immediately.</p>
                      </div>

                      <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
                        <p className="text-slate-400 text-xs uppercase mb-1">Registration Number</p>
                        <p className="text-cyan-400 font-mono">{recoveryResult.registration_no}</p>
                        <p className="text-slate-500 text-xs mt-1">Permanent - cannot be changed</p>
                      </div>

                      <Button 
                        onClick={() => downloadPrivateKey(recoveryResult.private_key, recoveryResult.registration_no, recoveryEmail)}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-5"
                        data-testid="download-recovery-key"
                      >
                        <Download className="mr-2 h-4 w-4" />
                        {t('downloadKey')}
                      </Button>

                      <Button 
                        variant="outline"
                        onClick={() => {
                          setRecoveryStep('email');
                          setRecoveryResult(null);
                        }}
                        className="w-full border-slate-700 text-slate-300"
                      >
                        Done - Go to Login
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-cyan-900/50 to-slate-950 items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500 rounded-full blur-3xl" />
        </div>
        
        <div className="relative z-10 max-w-lg text-center">
          <img 
            src="https://customer-assets.emergentagent.com/job_1e517678-33c0-4eb3-8a3b-3ca4dfedcd5f/artifacts/q7a98jzc_WhatsApp%20Image%202026-02-26%20at%2010.11.02.jpeg" 
            alt="B2B Intellica" 
            className="w-32 h-32 mx-auto mb-8 rounded-2xl object-contain bg-white p-2"
          />
          <h2 className="text-4xl font-bold text-white mb-4">B2B Intellica</h2>
          <p className="text-xl text-cyan-300 mb-8">Federated BI Platform</p>
          
          <div className="space-y-4 text-left">
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <Shield className="w-6 h-6 text-cyan-400" />
              <p className="text-slate-300">Privacy-preserving analytics</p>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <Lock className="w-6 h-6 text-cyan-400" />
              <p className="text-slate-300">Zero-Knowledge Proof authentication</p>
            </div>
            <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
              <Globe className="w-6 h-6 text-cyan-400" />
              <p className="text-slate-300">Federated ML models</p>
            </div>
          </div>

          {/* Language Selector */}
          <div className="mt-8 flex justify-center">
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                <Globe className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-800 border-slate-700">
                {languages.map(lang => (
                  <SelectItem key={lang} value={lang} className="text-white hover:bg-slate-700">
                    {languageNames[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="mt-8 text-slate-500 text-sm">
            Need help? <a href="#" className="text-cyan-400 hover:underline">Contact Support</a>
          </p>
        </div>
      </div>

      {/* Private Key Dialog (Login) */}
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent className="bg-slate-900 border-slate-800 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2 text-white">
              <Key className="w-5 h-5 text-cyan-500" />
              Enter Private Key
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Use your private key to generate a zero-knowledge proof.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-3 bg-slate-800 rounded-lg">
              <p className="text-slate-500 text-xs uppercase mb-1">Registration Number</p>
              <p className="text-cyan-400 font-mono">{loginRegNo}</p>
            </div>

            <div className="p-3 bg-slate-800 rounded-lg font-mono text-xs text-slate-400 break-all">
              <span className="text-slate-500">Challenge: </span>
              {challenge}
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300">Private Key</Label>
              <Input
                type="password"
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value)}
                placeholder="Paste your private key"
                className="bg-slate-800 border-slate-700 text-white font-mono"
                data-testid="private-key-input"
              />
            </div>

            {loginStep === 'proving' && (
              <div className="flex items-center justify-center p-4 bg-cyan-950/30 rounded-lg">
                <Loader2 className="w-6 h-6 animate-spin text-cyan-500 mr-3" />
                <span className="text-cyan-300">Generating ZKP Proof...</span>
              </div>
            )}

            <Alert className="bg-amber-950/30 border-amber-500/30">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <AlertDescription className="text-amber-200 text-sm">
                Your private key is never transmitted. Only the proof is sent.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button 
              variant="ghost" 
              onClick={() => {
                setShowKeyDialog(false);
                setLoginStep('credentials');
              }}
              className="text-slate-400"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProveIdentity}
              disabled={loginLoading || !privateKey}
              className="bg-cyan-600 hover:bg-cyan-500"
              data-testid="prove-btn"
            >
              {loginLoading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Verifying...</>
              ) : (
                'Prove Identity'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Signup Success Dialog */}
      <Dialog open={showSignupSuccess} onOpenChange={setShowSignupSuccess}>
        <DialogContent className="bg-slate-900 border-slate-800 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center gap-2 text-white">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              Workspace Created!
            </DialogTitle>
          </DialogHeader>
          
          {signupResult && (
            <div className="space-y-4">
              {signupResult.pdfDownloaded ? (
                <>
                  <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Download className="w-5 h-5 text-emerald-500" />
                      <p className="text-emerald-300 font-semibold">PDF Credentials Downloaded!</p>
                    </div>
                    <p className="text-slate-400 text-sm">{signupResult.message}</p>
                  </div>

                  <Alert className="bg-amber-950/30 border-amber-500/30">
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    <AlertDescription className="text-amber-200 text-sm">
                      <strong>Important:</strong> Your PDF contains your private key and registration number. 
                      Keep it secure - we cannot recover your private key if lost!
                    </AlertDescription>
                  </Alert>

                  <div className="p-4 bg-slate-800 rounded-lg">
                    <p className="text-slate-300 text-sm mb-2">To log in:</p>
                    <ol className="text-slate-400 text-sm list-decimal list-inside space-y-1">
                      <li>Open the downloaded PDF</li>
                      <li>Note your Registration Number and Private Key</li>
                      <li>Go to the Login tab</li>
                      <li>Enter your email and search for your registration number</li>
                      <li>Click "Prove Identity" and enter your private key</li>
                    </ol>
                  </div>

                  <Button 
                    onClick={() => {
                      setShowSignupSuccess(false);
                      setSignupResult(null);
                      setSignupData({ company_name: '', industry: '', region: '', admin_name: '', admin_email: '' });
                    }}
                    className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-5"
                  >
                    Continue to Login
                  </Button>
                </>
              ) : (
                <>
                  <div className="p-4 bg-emerald-950/30 border border-emerald-500/30 rounded-lg">
                    <p className="text-emerald-300 text-sm">Your company workspace is ready. Download your private key now!</p>
                  </div>

                  <div className="p-4 bg-slate-800 rounded-lg space-y-3">
                    <div>
                      <p className="text-slate-400 text-xs uppercase">Registration Number (Auto-Generated)</p>
                      <p className="text-cyan-400 font-mono text-lg">{signupResult.tenant?.registration_no}</p>
                      <p className="text-slate-500 text-xs">This is permanent and cannot be changed</p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs uppercase">Company</p>
                      <p className="text-white">{signupResult.tenant?.company_name}</p>
                    </div>
                  </div>

                  <Alert className="bg-red-950/30 border-red-500/30">
                    <AlertCircle className="h-4 w-4 text-red-500" />
                    <AlertDescription className="text-red-200 text-sm">
                      This private key will NOT be shown again. Download it now!
                    </AlertDescription>
                  </Alert>

                  <Button 
                    onClick={() => downloadPrivateKey(signupResult.private_key, signupResult.tenant?.registration_no, signupResult.user?.email)}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-5"
                    data-testid="download-key-btn"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Private Key
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => {
                      setShowSignupSuccess(false);
                      setSignupResult(null);
                    }}
                    className="w-full border-slate-700 text-slate-300"
                  >
                    Continue to Login
                  </Button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
