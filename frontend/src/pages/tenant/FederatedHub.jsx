import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Globe, Cpu, Users, TrendingUp, Loader2, CheckCircle, Shield } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function FederatedHub() {
  const { tenantId } = useParams();
  
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, [tenantId]);

  const fetchStatus = async () => {
    try {
      const response = await axios.get(`${API}/tenant/${tenantId}/federated/status`);
      setStatus(response.data);
    } catch (error) {
      toast.error('Failed to fetch federated status');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRound = async () => {
    setJoining(true);
    try {
      const response = await axios.post(`${API}/tenant/${tenantId}/federated/join`);
      toast.success('Successfully joined federated round!');
      fetchStatus();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to join round');
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="federated-hub-page">
      <div>
        <h1 className="text-3xl font-bold text-white">Federated Hub</h1>
        <p className="text-slate-400 mt-1">Participate in privacy-preserving global model training</p>
      </div>

      {/* Privacy Notice */}
      <Alert className="bg-emerald-950/30 border-emerald-500/30">
        <Shield className="h-4 w-4 text-emerald-500" />
        <AlertDescription className="text-emerald-300">
          <strong>Privacy Protected:</strong> Only model weights are shared, never your raw data. Your data stays within your tenant.
        </AlertDescription>
      </Alert>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Local Model */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-cyan-400 flex items-center gap-2">
              <Cpu className="w-5 h-5" />
              Local Model
            </CardTitle>
            <CardDescription>Your company's private model</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">Version</p>
                <p className="text-xl font-bold text-white">{status?.local_model?.version || 'N/A'}</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">Last Trained</p>
                <p className="text-white truncate">
                  {status?.local_model?.last_trained 
                    ? new Date(status.local_model.last_trained).toLocaleDateString() 
                    : 'Not trained'}
                </p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">MAE</p>
                <p className="text-xl font-bold text-white">{status?.local_model?.mae || 'N/A'}</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">MAPE</p>
                <p className="text-xl font-bold text-white">
                  {status?.local_model?.mape ? `${status.local_model.mape}%` : 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Global Model */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-emerald-400 flex items-center gap-2">
              <Globe className="w-5 h-5" />
              Global Model
            </CardTitle>
            <CardDescription>Federated model from all participants</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">Version</p>
                <p className="text-xl font-bold text-white">{status?.global_model?.version}</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">Participants</p>
                <p className="text-xl font-bold text-emerald-400 flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  {status?.global_model?.participants}
                </p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">MAE</p>
                <p className="text-xl font-bold text-white">{status?.global_model?.mae}</p>
              </div>
              <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400 text-sm">MAPE</p>
                <p className="text-xl font-bold text-white">{status?.global_model?.mape}%</p>
              </div>
            </div>

            <div className="mt-4 p-3 bg-slate-800 rounded-lg">
              <p className="text-slate-400 text-sm">Last Round</p>
              <p className="text-white">
                {status?.global_model?.last_round 
                  ? new Date(status.global_model.last_round).toLocaleString() 
                  : 'N/A'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Join Button */}
      <Card className="bg-gradient-to-r from-emerald-900/50 to-cyan-900/50 border-emerald-500/30">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white mb-2">Join Federated Learning Round</h3>
              <p className="text-slate-300">
                Contribute your local model to improve the global model for all participants.
              </p>
            </div>
            <Button
              onClick={handleJoinRound}
              disabled={joining}
              className="bg-emerald-600 hover:bg-emerald-500 px-8 py-6 text-lg"
              data-testid="join-round-btn"
            >
              {joining ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Joining...</>
              ) : (
                <><TrendingUp className="mr-2 h-5 w-5" />Join Round</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* How It Works */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader>
          <CardTitle className="text-white">How Federated Learning Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '1', title: 'Train Locally', desc: 'Train your model on private data' },
              { step: '2', title: 'Share Weights', desc: 'Only model parameters are sent (not data)' },
              { step: '3', title: 'Aggregate', desc: 'Server combines all model updates' },
              { step: '4', title: 'Improve', desc: 'Receive improved global model' }
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center mx-auto mb-3">
                  <span className="text-cyan-500 font-bold">{item.step}</span>
                </div>
                <h4 className="text-white font-medium">{item.title}</h4>
                <p className="text-slate-500 text-sm mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
