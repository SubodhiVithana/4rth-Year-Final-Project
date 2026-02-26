import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { 
  TrendingUp, Shield, Building2, Globe, ChevronRight, Lock, Users, 
  BarChart3, Zap, Database, LineChart, PieChart, Play
} from 'lucide-react';
import { useI18n } from '../lib/i18n';

export default function LandingPage() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const features = [
    {
      icon: LineChart,
      title: 'ML-Powered Forecasting',
      description: 'Prophet, ARIMA, and Exponential Smoothing models automatically analyze your data and recommend the best approach.',
      color: 'text-cyan-500'
    },
    {
      icon: PieChart,
      title: 'Smart Combo Engine',
      description: 'Discover product bundles using Apriori and FP-Growth algorithms for cross-selling opportunities.',
      color: 'text-emerald-500'
    },
    {
      icon: BarChart3,
      title: 'A/B Testing & KPIs',
      description: 'Statistical testing with T-Test and Cohen\'s d to validate business decisions with confidence.',
      color: 'text-amber-500'
    },
    {
      icon: Globe,
      title: 'Federated Learning',
      description: 'Collaborate on global models without sharing raw data - privacy-preserving intelligence.',
      color: 'text-purple-500'
    }
  ];

  const stats = [
    { value: '99.9%', label: 'Uptime' },
    { value: '300MB', label: 'Max Upload' },
    { value: '8', label: 'ML Models' },
    { value: '3', label: 'Languages' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white" data-testid="landing-page">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_1e517678-33c0-4eb3-8a3b-3ca4dfedcd5f/artifacts/q7a98jzc_WhatsApp%20Image%202026-02-26%20at%2010.11.02.jpeg" 
              alt="B2B Intellica" 
              className="w-10 h-10 rounded-lg object-contain bg-white p-1"
            />
            <span className="font-bold text-xl tracking-tight">
              B2B Intellica
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              className="text-slate-400 hover:text-white"
              onClick={() => navigate('/auth')}
            >
              {t('login')}
            </Button>
            <Button 
              className="bg-cyan-600 hover:bg-cyan-500"
              onClick={() => navigate('/auth')}
            >
              {t('signup')}
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-950/30 via-transparent to-transparent" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
        
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center relative z-10">
          {/* Left: Text */}
          <div className="space-y-8">
            <div>
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-tight">
                <span className="text-cyan-400">Federated BI</span>
                <br />
                for Sri Lankan
                <br />
                Manufacturers
              </h1>
            </div>
            
            <p className="text-xl text-slate-300 leading-relaxed max-w-xl">
              Turn sales data into decisions you can trust — without sharing raw company data. 
              Powered by advanced ML models and privacy-preserving technology.
            </p>

            <div className="flex flex-wrap gap-4">
              <Button 
                size="lg"
                className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-8 py-6 text-lg"
                onClick={() => navigate('/auth')}
                data-testid="hero-login-btn"
              >
                Get Started
                <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-white/20 hover:border-white/50 text-white px-8 py-6 text-lg"
                onClick={() => navigate('/auth')}
                data-testid="hero-signup-btn"
              >
                <Play className="mr-2 w-5 h-5" />
                Watch Demo
              </Button>
            </div>
          </div>

          {/* Right: Hero Illustration */}
          <div className="relative">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-8 border border-slate-700">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800 rounded-lg p-4">
                  <LineChart className="w-8 h-8 text-cyan-500 mb-2" />
                  <p className="text-sm text-slate-400">Prophet</p>
                  <p className="text-2xl font-bold text-white">92%</p>
                  <p className="text-xs text-emerald-400">Accuracy</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-4">
                  <BarChart3 className="w-8 h-8 text-emerald-500 mb-2" />
                  <p className="text-sm text-slate-400">ARIMA</p>
                  <p className="text-2xl font-bold text-white">88%</p>
                  <p className="text-xs text-emerald-400">Accuracy</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-4">
                  <PieChart className="w-8 h-8 text-amber-500 mb-2" />
                  <p className="text-sm text-slate-400">Apriori</p>
                  <p className="text-2xl font-bold text-white">156</p>
                  <p className="text-xs text-slate-400">Bundles</p>
                </div>
                <div className="bg-slate-800 rounded-lg p-4">
                  <Zap className="w-8 h-8 text-purple-500 mb-2" />
                  <p className="text-sm text-slate-400">T-Test</p>
                  <p className="text-2xl font-bold text-white">p&lt;0.05</p>
                  <p className="text-xs text-emerald-400">Significant</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bullets */}
      <section className="py-8 px-6 border-y border-white/5 bg-slate-900/50">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-center gap-8 md:gap-16">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-cyan-500" />
            <span className="text-slate-300 text-sm">No raw data leaves your company</span>
          </div>
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-emerald-500" />
            <span className="text-slate-300 text-sm">Multi-tenant secure workspaces</span>
          </div>
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-amber-500" />
            <span className="text-slate-300 text-sm">Zero-Knowledge Proof auth</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Enterprise-Grade ML Analytics
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Built for manufacturing companies that value data privacy and intelligent decision-making.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={index}
                className="bg-slate-900 border-slate-800 hover:border-cyan-500/50 transition-all duration-300"
              >
                <CardContent className="p-6 space-y-4">
                  <feature.icon className={`w-12 h-12 ${feature.color}`} />
                  <h3 className="text-xl font-bold text-white">{feature.title}</h3>
                  <p className="text-slate-400 text-sm">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-6 bg-slate-900/50 border-y border-white/5">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-cyan-500">{stat.value}</div>
              <div className="text-slate-400 text-sm uppercase tracking-wider mt-2">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-center mb-16">
            How It Works
          </h2>
          
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Sign Up', desc: 'Create secure workspace with ZKP authentication', icon: Shield },
              { step: '02', title: 'Upload Data', desc: 'Import sales data (up to 300MB) - it never leaves your tenant', icon: Database },
              { step: '03', title: 'Auto-Analyze', desc: 'ML models automatically select best approach', icon: Zap },
              { step: '04', title: 'Get Insights', desc: 'Forecasts, bundles, and statistical analysis', icon: TrendingUp }
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="text-cyan-500/30 text-6xl font-bold">{item.step}</div>
                <item.icon className="w-8 h-8 text-cyan-500 my-4" />
                <h3 className="text-xl font-bold text-white">{item.title}</h3>
                <p className="text-slate-400 text-sm mt-2">{item.desc}</p>
                {index < 3 && (
                  <div className="hidden md:block absolute top-8 right-0 w-full h-px bg-gradient-to-r from-cyan-500/50 to-transparent" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-950/50 to-blue-950/50" />
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            Ready to Transform Your BI?
          </h2>
          <p className="text-slate-300 text-lg mb-8">
            Join Sri Lankan manufacturers using federated intelligence.
          </p>
          <Button 
            size="lg"
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-12 py-6 text-lg"
            onClick={() => navigate('/auth')}
            data-testid="cta-btn"
          >
            Get Started Free
            <ChevronRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-white/5 bg-slate-950">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <img 
              src="https://customer-assets.emergentagent.com/job_1e517678-33c0-4eb3-8a3b-3ca4dfedcd5f/artifacts/q7a98jzc_WhatsApp%20Image%202026-02-26%20at%2010.11.02.jpeg" 
              alt="B2B Intellica" 
              className="w-8 h-8 rounded object-contain bg-white p-1"
            />
            <span className="font-bold">B2B Intellica</span>
          </div>
          <div className="flex gap-8 text-sm text-slate-400">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Documentation</a>
          </div>
          <p className="text-slate-500 text-sm">© 2025 B2B Intellica. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
