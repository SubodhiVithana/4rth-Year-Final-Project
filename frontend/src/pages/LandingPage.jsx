import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { AspectRatio } from '../components/ui/aspect-ratio';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Shield, Building2, Globe, Play, ChevronRight, Lock, Users, TrendingUp } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export default function LandingPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [showVideo, setShowVideo] = useState(false);

  const features = [
    {
      icon: Shield,
      title: t('feature1Title'),
      description: t('feature1Desc'),
      color: 'text-sky-500'
    },
    {
      icon: Building2,
      title: t('feature2Title'),
      description: t('feature2Desc'),
      color: 'text-orange-500'
    },
    {
      icon: Globe,
      title: t('feature3Title'),
      description: t('feature3Desc'),
      color: 'text-emerald-500'
    }
  ];

  const stats = [
    { value: '99.9%', label: 'Uptime' },
    { value: '15+', label: 'Active Tenants' },
    { value: '0', label: 'Data Breaches' },
    { value: '95%', label: 'Forecast Accuracy' }
  ];

  return (
    <div className="min-h-screen bg-neutral-950 text-white" data-testid="landing-page">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-neutral-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-sky-600 rounded-sm flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="font-heading text-2xl font-bold tracking-tight uppercase">
              {t('title')}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              className="text-neutral-400 hover:text-white"
              onClick={() => navigate('/login')}
              data-testid="nav-login-btn"
            >
              {t('login')}
            </Button>
            <Button 
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider"
              onClick={() => navigate('/signup')}
              data-testid="nav-signup-btn"
            >
              {t('signup')}
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 grid-pattern">
        <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-transparent" />
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center relative z-10">
          {/* Left: Text */}
          <div className="space-y-8 animate-fade-in-up">
            <div>
              <h1 className="font-heading text-5xl md:text-7xl font-black tracking-tighter uppercase leading-none">
                {t('title')}
              </h1>
              <p className="text-sky-500 font-heading text-xl md:text-2xl font-medium tracking-wide uppercase mt-2">
                {t('subtitle')}
              </p>
            </div>
            
            <p className="text-lg md:text-xl text-neutral-300 leading-relaxed max-w-xl">
              {t('heroText')}
            </p>
            <p className="text-neutral-400">
              {t('heroSubtext')}
            </p>

            <div className="flex flex-wrap gap-4">
              <Button 
                size="lg"
                className="bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider px-8 py-6 text-lg transition-all hover:shadow-[0_0_30px_rgba(14,165,233,0.4)]"
                onClick={() => navigate('/login')}
                data-testid="hero-login-btn"
              >
                {t('login')}
                <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-white/20 hover:border-white/50 text-white font-medium uppercase tracking-wider px-8 py-6 text-lg"
                onClick={() => navigate('/signup')}
                data-testid="hero-signup-btn"
              >
                {t('signup')}
              </Button>
              <Button 
                size="lg"
                variant="ghost"
                className="text-neutral-400 hover:text-white font-medium uppercase tracking-wider px-8 py-6 text-lg"
                onClick={() => setShowVideo(true)}
                data-testid="hero-demo-btn"
              >
                <Play className="mr-2 w-5 h-5" />
                {t('watchDemo')}
              </Button>
            </div>
          </div>

          {/* Right: Video Card */}
          <div className="animate-fade-in-up animate-delay-200">
            <Card className="bg-neutral-900/50 border-white/10 overflow-hidden group cursor-pointer" onClick={() => setShowVideo(true)}>
              <CardContent className="p-0 relative">
                <AspectRatio ratio={16/9}>
                  <div className="w-full h-full bg-gradient-to-br from-sky-950 to-neutral-900 flex items-center justify-center relative">
                    <img 
                      src="https://images.unsplash.com/photo-1583737097428-af53774819a2?crop=entropy&cs=srgb&fm=jpg&q=85&w=800" 
                      alt="Manufacturing"
                      className="w-full h-full object-cover opacity-50"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-20 h-20 bg-sky-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform group-hover:shadow-[0_0_40px_rgba(14,165,233,0.5)]">
                        <Play className="w-8 h-8 text-white ml-1" />
                      </div>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-sm text-neutral-300 font-medium">Watch: How B2B Intellica Works</p>
                      <p className="text-xs text-neutral-500">2 min overview</p>
                    </div>
                  </div>
                </AspectRatio>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Trust Bullets */}
      <section className="py-8 px-6 border-y border-white/5 bg-neutral-900/30">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-center gap-8 md:gap-16">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-sky-500" />
            <span className="text-neutral-300 text-sm">No raw data leaves your company</span>
          </div>
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-orange-500" />
            <span className="text-neutral-300 text-sm">Multi-tenant secure workspaces</span>
          </div>
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-emerald-500" />
            <span className="text-neutral-300 text-sm">Federated global forecasting</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight uppercase mb-4">
              Enterprise-Grade BI
            </h2>
            <p className="text-neutral-400 max-w-2xl mx-auto">
              Built for manufacturing companies that value data privacy and collaborative intelligence.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={index}
                className="feature-card bg-neutral-900 border-white/10 p-8 hover:border-sky-500/50 transition-all duration-500 animate-fade-in-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-0 space-y-4">
                  <feature.icon className={`w-12 h-12 ${feature.color}`} />
                  <h3 className="font-heading text-2xl font-bold tracking-tight">{feature.title}</h3>
                  <p className="text-neutral-400">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-6 bg-neutral-900/50 border-y border-white/5">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="font-heading text-4xl md:text-5xl font-black text-sky-500">{stat.value}</div>
              <div className="text-neutral-400 text-sm uppercase tracking-wider mt-2">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="font-heading text-4xl md:text-5xl font-bold tracking-tight uppercase text-center mb-16">
            How It Works
          </h2>
          
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Sign Up', desc: 'Create secure workspace with ZKP authentication' },
              { step: '02', title: 'Upload Data', desc: 'Import sales data - it never leaves your tenant' },
              { step: '03', title: 'Train Locally', desc: 'Build forecasting models on your own data' },
              { step: '04', title: 'Collaborate', desc: 'Share model insights, not raw data' }
            ].map((item, index) => (
              <div key={index} className="relative">
                <div className="text-sky-500/30 font-heading text-6xl font-black">{item.step}</div>
                <h3 className="font-heading text-xl font-bold mt-2">{item.title}</h3>
                <p className="text-neutral-400 text-sm mt-2">{item.desc}</p>
                {index < 3 && (
                  <div className="hidden md:block absolute top-8 right-0 w-full h-px bg-gradient-to-r from-sky-500/50 to-transparent" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-sky-950/50 to-orange-950/30" />
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <h2 className="font-heading text-4xl md:text-6xl font-black tracking-tighter uppercase mb-6">
            Ready to Transform Your BI?
          </h2>
          <p className="text-neutral-300 text-lg mb-8">
            Join Sri Lankan manufacturers already using federated intelligence.
          </p>
          <Button 
            size="lg"
            className="bg-orange-500 hover:bg-orange-400 text-white font-bold uppercase tracking-wider px-12 py-6 text-lg transition-all hover:shadow-[0_0_40px_rgba(249,115,22,0.4)]"
            onClick={() => navigate('/signup')}
            data-testid="cta-signup-btn"
          >
            Get Started Free
            <ChevronRight className="ml-2 w-5 h-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-white/5 bg-neutral-950">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-sky-600 rounded-sm flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="font-heading text-lg font-bold tracking-tight uppercase">B2B Intellica</span>
          </div>
          <div className="flex gap-8 text-sm text-neutral-400">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Documentation</a>
          </div>
          <p className="text-neutral-500 text-sm">© 2025 B2B Intellica. All rights reserved.</p>
        </div>
      </footer>

      {/* Video Modal */}
      <Dialog open={showVideo} onOpenChange={setShowVideo}>
        <DialogContent className="bg-neutral-900 border-white/10 max-w-4xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">How B2B Intellica Works</DialogTitle>
          </DialogHeader>
          <AspectRatio ratio={16/9}>
            <div className="w-full h-full bg-neutral-800 flex items-center justify-center rounded-sm">
              <div className="text-center">
                <Play className="w-16 h-16 text-neutral-600 mx-auto mb-4" />
                <p className="text-neutral-400">Demo video placeholder</p>
                <p className="text-neutral-500 text-sm mt-2">Add your video URL here</p>
              </div>
            </div>
          </AspectRatio>
        </DialogContent>
      </Dialog>
    </div>
  );
}
