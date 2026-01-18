import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Building2, Search, ChevronRight, ArrowLeft, TrendingUp, Users } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

export default function TenantSelector() {
  const navigate = useNavigate();
  const { tenants, selectTenant } = useAuth();
  const { t } = useI18n();
  const [search, setSearch] = useState('');

  const filteredTenants = tenants.filter(tenant =>
    tenant.company_name?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelectTenant = (tenant) => {
    selectTenant(tenant);
    navigate(`/tenant/${tenant.id}/overview`);
  };

  return (
    <div className="min-h-screen bg-neutral-950 grid-pattern" data-testid="tenant-selector">
      <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 via-transparent to-transparent" />
      
      {/* Top Navigation */}
      <nav className="h-16 bg-neutral-950/80 backdrop-blur-md border-b border-white/5 flex items-center px-6 sticky top-0 z-50">
        <Button
          variant="ghost"
          className="text-neutral-400 hover:text-white"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Common Dashboard
        </Button>
      </nav>

      <div className="p-6 md:p-8 max-w-4xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-sky-600 rounded-sm flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-heading text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">
            {t('chooseWorkspace')}
          </h1>
          <p className="text-neutral-400 mt-2">
            Select a company to view its private dashboard
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-500" />
          <Input
            placeholder={t('searchCompany')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-12 h-12 bg-black/50 border-white/10 focus:border-sky-500 text-white placeholder:text-neutral-600"
            data-testid="tenant-search-input"
          />
        </div>

        {/* Tenant List */}
        <div className="space-y-4">
          {filteredTenants.length === 0 ? (
            <Card className="bg-neutral-900/80 border-white/10">
              <CardContent className="py-12 text-center">
                <Building2 className="w-12 h-12 text-neutral-600 mx-auto mb-4" />
                <p className="text-neutral-400">No companies found</p>
                <p className="text-neutral-500 text-sm mt-1">
                  {search ? 'Try a different search term' : 'You don\'t have access to any workspaces'}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredTenants.map((tenant) => (
              <Card 
                key={tenant.id}
                className="bg-neutral-900/80 border-white/10 hover:border-sky-500/50 transition-all cursor-pointer group"
                onClick={() => handleSelectTenant(tenant)}
                data-testid={`tenant-card-${tenant.id}`}
              >
                <CardContent className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-neutral-800 rounded-sm flex items-center justify-center group-hover:bg-sky-600 transition-colors">
                      <Building2 className="w-6 h-6 text-neutral-400 group-hover:text-white" />
                    </div>
                    <div>
                      <h3 className="font-heading text-xl font-bold text-white group-hover:text-sky-400 transition-colors">
                        {tenant.company_name}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                        <Badge variant="outline" className={`
                          ${tenant.role === 'admin' ? 'border-orange-500 text-orange-400' : 'border-sky-500 text-sky-400'}
                        `}>
                          {tenant.role}
                        </Badge>
                        <span className="text-neutral-500 text-sm">{tenant.region}</span>
                      </div>
                    </div>
                  </div>
                  <Button
                    className="bg-sky-600 hover:bg-sky-500 text-white font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity"
                    data-testid={`enter-dashboard-${tenant.id}`}
                  >
                    {t('enterDashboard')}
                    <ChevronRight className="ml-2 w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Info */}
        <div className="mt-8 p-4 bg-neutral-900/50 border border-white/5 rounded-sm">
          <p className="text-neutral-500 text-sm text-center">
            <Users className="w-4 h-4 inline mr-2" />
            Each workspace contains isolated data. Your company's raw data never leaves your tenant.
          </p>
        </div>
      </div>
    </div>
  );
}
