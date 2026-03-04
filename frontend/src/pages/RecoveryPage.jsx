import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../components/ui/input-otp';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Key, Loader2, AlertTriangle, Download, Copy, Check, Mail, ShieldCheck, TrendingUp, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '../lib/i18n';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

export default function RecoveryPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  
  const [step, setStep] = useState(1); // 1: email, 2: otp, 3: new key
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [privateKey, setPrivateKey] = useState('');
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [copied, setCopied] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Cooldown timer for resend OTP
  useState(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!email) {
      toast.error('Please enter your email');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/recover/send-otp`, { email });
      setDemoOtp(response.data.otp_for_demo); // For demo purposes
      setStep(2);
      setResendCooldown(60); // Start 60 second cooldown
      toast.success('OTP sent to your email');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/recover/send-otp`, { email });
      setDemoOtp(response.data.otp_for_demo);
      setResendCooldown(60); // Reset cooldown
      setOtp(''); // Clear old OTP
      toast.success('New OTP sent to your email');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      toast.error('Please enter complete OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/recover/verify-otp`, { email, otp });
      setPrivateKey(response.data.private_key);
      setStep(3);
      setShowKeyDialog(true);
      toast.success('New private key generated');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(privateKey);
    setCopied(true);
    toast.success('Private key copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadKey = () => {
    const content = `B2B Intellica Private Key (Recovery)
====================================
Email: ${email}
Private Key: ${privateKey}

IMPORTANT: Keep this file secure. This key cannot be recovered if lost.
Generated: ${new Date().toISOString()}
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `b2b-intellica-recovered-key.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Key file downloaded');
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-6 grid-pattern" data-testid="recovery-page">
      <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-transparent" />
      
      <div className="w-full max-w-md relative z-10">
        {/* Back to login */}
        <Link 
          to="/login" 
          className="inline-flex items-center text-neutral-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to login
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
              <Key className="w-6 h-6 text-orange-500" />
              {t('recoverAccess')}
            </CardTitle>
            <CardDescription className="text-neutral-400">
              {t('recoverSubtitle')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Step Indicator */}
            <div className="flex items-center justify-between mb-8">
              {[
                { num: 1, label: 'Email' },
                { num: 2, label: 'Verify OTP' },
                { num: 3, label: 'New Key' }
              ].map((s, i) => (
                <div key={s.num} className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    step >= s.num ? 'bg-sky-600 text-white' : 'bg-neutral-800 text-neutral-500'
                  }`}>
                    {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                  </div>
                  <span className={`ml-2 text-sm ${step >= s.num ? 'text-white' : 'text-neutral-500'}`}>
                    {s.label}
                  </span>
                  {i < 2 && (
                    <div className={`w-12 h-px mx-2 ${step > s.num ? 'bg-sky-500' : 'bg-neutral-700'}`} />
                  )}
                </div>
              ))}
            </div>

            {/* Step 1: Email */}
            {step === 1 && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-neutral-300">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@company.com"
                    className="bg-black/50 border-white/10 focus:border-sky-500 text-white"
                    required
                    data-testid="recovery-email-input"
                  />
                </div>

                <Button 
                  type="submit"
                  className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider"
                  disabled={loading}
                  data-testid="send-otp-btn"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="mr-2 h-4 w-4" />
                      {t('sendOTP')}
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* Step 2: OTP Verification */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-neutral-400 text-sm mb-4">
                    Enter the 6-digit code sent to <span className="text-white">{email}</span>
                  </p>
                  
                  {/* Demo OTP hint */}
                  {demoOtp && (
                    <Alert className="bg-sky-950/30 border-sky-500/30 mb-4">
                      <AlertDescription className="text-sky-200 text-sm">
                        Demo OTP: <span className="font-mono font-bold">{demoOtp}</span>
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="flex justify-center mb-6">
                    <InputOTP value={otp} onChange={setOtp} maxLength={6}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} className="bg-black/50 border-white/10 text-white" />
                        <InputOTPSlot index={1} className="bg-black/50 border-white/10 text-white" />
                        <InputOTPSlot index={2} className="bg-black/50 border-white/10 text-white" />
                        <InputOTPSlot index={3} className="bg-black/50 border-white/10 text-white" />
                        <InputOTPSlot index={4} className="bg-black/50 border-white/10 text-white" />
                        <InputOTPSlot index={5} className="bg-black/50 border-white/10 text-white" />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>

                <Button 
                  onClick={handleVerifyOtp}
                  className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider"
                  disabled={loading || otp.length !== 6}
                  data-testid="verify-otp-btn"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      {t('verifyOTP')}
                    </>
                  )}
                </Button>

                <Button 
                  variant="ghost"
                  className="w-full text-neutral-400"
                  onClick={() => setStep(1)}
                >
                  Use different email
                </Button>

                {/* Resend OTP Button */}
                <Button 
                  variant="outline"
                  className="w-full border-sky-500/30 text-sky-400 hover:bg-sky-500/10"
                  onClick={handleResendOtp}
                  disabled={loading || resendCooldown > 0}
                  data-testid="resend-otp-btn"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  {resendCooldown > 0 ? (
                    `Resend OTP in ${resendCooldown}s`
                  ) : (
                    'Resend OTP'
                  )}
                </Button>
              </div>
            )}

            {/* Security Note */}
            <Alert className="mt-6 bg-sky-950/30 border-sky-500/30">
              <AlertTriangle className="h-4 w-4 text-sky-500" />
              <AlertDescription className="text-sky-200 text-sm">
                OTP will be sent to your registered email address. Check your inbox and spam folder.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* New Private Key Dialog */}
      <Dialog open={showKeyDialog} onOpenChange={() => {}}>
        <DialogContent className="bg-neutral-900 border-white/10 sm:max-w-lg" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2 text-emerald-500">
              <Check className="w-5 h-5" />
              New Private Key Generated
            </DialogTitle>
            <DialogDescription className="text-neutral-400">
              Your old key has been revoked. Save this new key securely.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-neutral-300 flex items-center gap-2">
                <Key className="w-4 h-4 text-orange-500" />
                Your New Private Key
              </Label>
              <div className="p-4 bg-black/50 border border-orange-500/30 rounded-sm font-mono text-sm text-orange-300 break-all">
                {privateKey}
              </div>
            </div>

            <Alert className="bg-red-950/30 border-red-500/30">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-200 text-sm">
                <strong>IMPORTANT:</strong> This key will NOT be shown again. We do not store it.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="flex-1 border-white/20 text-white"
                onClick={handleCopyKey}
                data-testid="copy-new-key-btn"
              >
                {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Key'}
              </Button>
              <Button 
                variant="outline"
                className="flex-1 border-white/20 text-white"
                onClick={handleDownloadKey}
                data-testid="download-new-key-btn"
              >
                <Download className="mr-2 h-4 w-4" />
                {t('downloadKey')}
              </Button>
            </div>
          </div>

          <DialogFooter>
            <Button 
              onClick={() => navigate('/login')}
              className="w-full bg-sky-600 hover:bg-sky-500"
              data-testid="go-to-login-btn"
            >
              I've Saved My Key - Go to Login
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
