import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { 
  Building2, Globe, Settings, LogOut, ChevronRight, User, Clock, TrendingUp
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

export default function NetworkHub() {
  const navigate = useNavigate();
  const { user, tenant, logout } = useAuth();
  const { t } = useI18n();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleEnterDashboard = () => {
    if (tenant?.id) {
      navigate(`/tenant/${tenant.id}/overview`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950" data-testid="network-hub">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_1e517678-33c0-4eb3-8a3b-3ca4dfedcd5f/artifacts/q7a98jzc_WhatsApp%20Image%202026-02-26%20at%2010.11.02.jpeg" 
              alt="B2B Intellica" 
              className="w-10 h-10 rounded-lg object-contain bg-white p-1"
            />
            <span className="font-bold text-xl text-white">B2B Intellica</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-white font-medium">{user?.name}</p>
              <p className="text-slate-400 text-sm">{user?.email}</p>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={handleLogout}
              className="text-slate-400 hover:text-white"
              data-testid="logout-btn"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-slate-400">
            Access your company dashboard or explore industry insights.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card 
            className="bg-gradient-to-br from-cyan-900/50 to-slate-900 border-cyan-500/30 cursor-pointer hover:border-cyan-400 transition-all"
            onClick={() => navigate('/common-hub')}
            data-testid="common-hub-card"
          >
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                <Globe className="w-6 h-6 text-cyan-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Common Hub</h3>
                <p className="text-slate-400 text-sm">Industry insights</p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
            </CardContent>
          </Card>

          <Card 
            className="bg-gradient-to-br from-emerald-900/50 to-slate-900 border-emerald-500/30 cursor-pointer hover:border-emerald-400 transition-all"
            onClick={handleEnterDashboard}
            data-testid="my-dashboard-card"
          >
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">My Dashboard</h3>
                <p className="text-slate-400 text-sm">Company workspace</p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
            </CardContent>
          </Card>

          <Card 
            className="bg-gradient-to-br from-purple-900/50 to-slate-900 border-purple-500/30 cursor-pointer hover:border-purple-400 transition-all"
            onClick={() => tenant?.id && navigate(`/tenant/${tenant.id}/settings`)}
            data-testid="settings-card"
          >
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Settings className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Settings</h3>
                <p className="text-slate-400 text-sm">Profile & preferences</p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 ml-auto" />
            </CardContent>
          </Card>
        </div>

        {/* My Workspace */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">My Workspace</h2>
          
          {tenant ? (
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                      <Building2 className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl text-white">{tenant.company_name}</CardTitle>
                      <CardDescription className="text-slate-400">
                        Registration: <span className="font-mono text-cyan-400">{tenant.registration_no}</span>
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 bg-emerald-500/20 rounded-full">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-emerald-400 text-sm">Active</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                      <User className="w-4 h-4" />
                      Role
                    </div>
                    <p className="text-white font-medium capitalize">{user?.role}</p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                      <Clock className="w-4 h-4" />
                      Member Since
                    </div>
                    <p className="text-white font-medium">Jan 2025</p>
                  </div>
                  <div className="p-4 bg-slate-800 rounded-lg">
                    <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
                      <TrendingUp className="w-4 h-4" />
                      Data Status
                    </div>
                    <p className="text-white font-medium">Ready</p>
                  </div>
                </div>

                <Button 
                  onClick={handleEnterDashboard}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 font-semibold py-5"
                  data-testid="enter-dashboard-btn"
                >
                  Enter Dashboard
                  <ChevronRight className="w-5 h-5 ml-2" />
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-slate-900 border-slate-800">
              <CardContent className="p-12 text-center">
                <Building2 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Workspace Found</h3>
                <p className="text-slate-400 mb-6">
                  You don't have access to any company workspace yet.
                </p>
                <Button 
                  onClick={() => navigate('/auth')}
                  className="bg-cyan-600 hover:bg-cyan-500"
                >
                  Create Workspace
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { label: 'ML Models', value: '4', desc: 'Forecasting' },
            { label: 'Association', value: '2', desc: 'Algorithms' },
            { label: 'Statistical', value: '2', desc: 'Tests' },
            { label: 'Languages', value: '3', desc: 'Supported' }
          ].map((stat, i) => (
            <div key={i} className="p-4 bg-slate-900 border border-slate-800 rounded-lg text-center">
              <p className="text-3xl font-bold text-cyan-500">{stat.value}</p>
              <p className="text-white font-medium">{stat.label}</p>
              <p className="text-slate-500 text-sm">{stat.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
