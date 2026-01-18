import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Shield, Key, Loader2, AlertCircle, TrendingUp, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, generateProof } = useAuth();
  const { t } = useI18n();
  
  const [email, setEmail] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('credentials'); // credentials, challenge, proving
  const [challenge, setChallenge] = useState('');
  const [showKeyDialog, setShowKeyDialog] = useState(false);

  const handleGetChallenge = async (e) => {
    e.preventDefault();
    if (!email || !tenantId) {
      toast.error('Please enter email and tenant ID');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/challenge`, {
        email,
        tenant_id: tenantId
      });
      setChallenge(response.data.challenge);
      setStep('challenge');
      setShowKeyDialog(true);
      toast.success('Challenge received. Enter your private key to prove identity.');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to get challenge');
    } finally {
      setLoading(false);
    }
  };

  const handleProveIdentity = async () => {
    if (!privateKey) {
      toast.error('Please enter your private key');
      return;
    }

    setLoading(true);
    setStep('proving');
    
    try {
      // Generate proof from private key
      const proof = generateProof(challenge, privateKey);
      
      // Simulate proof generation time
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const response = await axios.post(`${API}/auth/verify`, {
        email,
        tenant_id: tenantId,
        challenge,
        proof
      });

      await login(response.data);
      toast.success('Login successful!');
      setShowKeyDialog(false);
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
      setStep('challenge');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-6 grid-pattern" data-testid="login-page">
      <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-transparent" />
      
      <div className="w-full max-w-md relative z-10">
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
          <CardHeader className="space-y-1">
            <CardTitle className="font-heading text-2xl font-bold tracking-tight flex items-center gap-2">
              <Shield className="w-6 h-6 text-sky-500" />
              {t('secureLogin')}
            </CardTitle>
            <CardDescription className="text-neutral-400">
              {t('zkpAuth')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGetChallenge} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-neutral-300">{t('email')}</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com"
                  className="bg-black/50 border-white/10 focus:border-sky-500 text-white placeholder:text-neutral-600"
                  required
                  data-testid="login-email-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tenantId" className="text-neutral-300">{t('tenantId')}</Label>
                <Input
                  id="tenantId"
                  type="text"
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                  placeholder="Enter your company/tenant ID"
                  className="bg-black/50 border-white/10 focus:border-sky-500 text-white placeholder:text-neutral-600"
                  required
                  data-testid="login-tenant-input"
                />
              </div>

              <Alert className="bg-sky-950/30 border-sky-500/30">
                <Shield className="h-4 w-4 text-sky-500" />
                <AlertDescription className="text-sky-200 text-sm">
                  {t('noPasswordNote')}
                </AlertDescription>
              </Alert>

              <Button 
                type="submit"
                className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider py-6"
                disabled={loading}
                data-testid="prove-identity-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Getting Challenge...
                  </>
                ) : (
                  <>
                    <Key className="mr-2 h-4 w-4" />
                    {t('proveIdentity')}
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 flex flex-col gap-2 text-center text-sm">
              <Link 
                to="/recovery" 
                className="text-sky-500 hover:text-sky-400 transition-colors"
                data-testid="lost-key-link"
              >
                {t('lostKey')}
              </Link>
              <Link 
                to="/signup" 
                className="text-neutral-400 hover:text-white transition-colors"
                data-testid="create-account-link"
              >
                {t('createAccount')}
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Private Key Dialog */}
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent className="bg-neutral-900 border-white/10 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl flex items-center gap-2">
              <Key className="w-5 h-5 text-sky-500" />
              Enter Private Key
            </DialogTitle>
            <DialogDescription className="text-neutral-400">
              Use your private key to generate a zero-knowledge proof.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-3 bg-neutral-800 rounded-sm font-mono text-xs text-neutral-400 break-all">
              <span className="text-neutral-500">Challenge: </span>
              {challenge}
            </div>

            <div className="space-y-2">
              <Label className="text-neutral-300">Private Key</Label>
              <Input
                type="password"
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value)}
                placeholder="Enter your private key"
                className="bg-black/50 border-white/10 focus:border-sky-500 text-white font-mono"
                data-testid="private-key-input"
              />
            </div>

            {step === 'proving' && (
              <div className="flex items-center justify-center p-4 bg-sky-950/30 rounded-sm">
                <Loader2 className="w-6 h-6 animate-spin text-sky-500 mr-3" />
                <span className="text-sky-300 proof-generating">Generating ZKP Proof...</span>
              </div>
            )}

            <Alert className="bg-orange-950/30 border-orange-500/30">
              <AlertCircle className="h-4 w-4 text-orange-500" />
              <AlertDescription className="text-orange-200 text-sm">
                Your private key is never transmitted. Only the proof is sent to verify your identity.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button 
              variant="ghost" 
              onClick={() => {
                setShowKeyDialog(false);
                setStep('credentials');
              }}
              className="text-neutral-400"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleProveIdentity}
              disabled={loading || !privateKey}
              className="bg-sky-600 hover:bg-sky-500"
              data-testid="submit-proof-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Prove Identity'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
