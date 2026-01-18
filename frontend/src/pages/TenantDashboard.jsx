import { useState, useEffect } from 'react';
import { Outlet, useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { 
  TrendingUp, Building2, LayoutDashboard, MousePointerClick, Upload, 
  LineChart, FileText, History, Settings, LogOut, ChevronDown, Menu, X, Globe
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n, languageNames } from '../lib/i18n';

const navItems = [
  { path: 'overview', label: 'overview', icon: LayoutDashboard },
  { path: 'drilldown', label: 'drilldown', icon: MousePointerClick },
  { path: 'upload', label: 'upload', icon: Upload },
  { path: 'forecasting', label: 'forecasting', icon: LineChart },
  { path: 'reports', label: 'reports', icon: FileText },
  { path: 'activity', label: 'activity', icon: History },
  { path: 'settings', label: 'settings', icon: Settings },
];

export default function TenantDashboard() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, tenants, currentTenant, selectTenant, logout } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    // Set current tenant if not set
    if (!currentTenant && tenants.length > 0) {
      const tenant = tenants.find(t => t.id === tenantId);
      if (tenant) selectTenant(tenant);
    }
  }, [tenantId, tenants, currentTenant, selectTenant]);

  const handleTenantChange = (newTenantId) => {
    const tenant = tenants.find(t => t.id === newTenantId);
    if (tenant) {
      selectTenant(tenant);
      navigate(`/tenant/${newTenantId}/overview`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const currentPath = location.pathname.split('/').pop();

  return (
    <div className="min-h-screen bg-neutral-950 flex" data-testid="tenant-dashboard">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-neutral-950 border-r border-white/5 h-screen flex flex-col fixed left-0 top-0 z-40 transition-all duration-300`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-white/5">
          <div className="w-10 h-10 bg-sky-600 rounded-sm flex items-center justify-center flex-shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          {sidebarOpen && (
            <span className="ml-3 font-heading text-lg font-bold tracking-tight uppercase text-white">
              B2B Intellica
            </span>
          )}
        </div>

        {/* Tenant Selector */}
        {sidebarOpen && (
          <div className="p-4 border-b border-white/5">
            <Select value={tenantId} onValueChange={handleTenantChange}>
              <SelectTrigger className="bg-neutral-900 border-white/10 text-white" data-testid="tenant-selector">
                <Building2 className="w-4 h-4 mr-2 text-sky-500" />
                <SelectValue placeholder="Select company" />
              </SelectTrigger>
              <SelectContent className="bg-neutral-900 border-white/10">
                {tenants.map(tenant => (
                  <SelectItem key={tenant.id} value={tenant.id} className="text-white hover:bg-white/10">
                    {tenant.company_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map(item => {
            const isActive = currentPath === item.path;
            return (
              <Link
                key={item.path}
                to={`/tenant/${tenantId}/${item.path}`}
                className={`sidebar-nav-item mx-2 my-1 ${isActive ? 'active' : ''}`}
                data-testid={`nav-${item.path}`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span>{t(item.label)}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="h-12 flex items-center justify-center border-t border-white/5 text-neutral-400 hover:text-white transition-colors"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 ${sidebarOpen ? 'ml-64' : 'ml-16'} transition-all duration-300`}>
        {/* Top Bar */}
        <header className="h-16 bg-neutral-950/80 backdrop-blur-md border-b border-white/5 flex items-center px-6 justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h1 className="font-heading text-lg font-bold text-white uppercase tracking-wider">
              {currentTenant?.company_name || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-32 bg-neutral-900 border-white/10 text-white" data-testid="language-selector">
                <Globe className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-neutral-900 border-white/10">
                {languages.map(lang => (
                  <SelectItem key={lang} value={lang} className="text-white hover:bg-white/10">
                    {languageNames[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 text-neutral-400 hover:text-white">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-sky-600 text-white text-sm">
                      {user?.name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline">{user?.name}</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-neutral-900 border-white/10" align="end">
                <DropdownMenuItem className="text-white" onClick={() => navigate('/dashboard')}>
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Common Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem className="text-white" onClick={() => navigate('/select-tenant')}>
                  <Building2 className="w-4 h-4 mr-2" />
                  Switch Workspace
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem className="text-red-400" onClick={handleLogout} data-testid="user-logout-btn">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
