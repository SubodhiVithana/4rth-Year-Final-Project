import { useState, useEffect } from 'react';
import { Outlet, useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { 
  LayoutDashboard, Upload, LineChart, MousePointerClick, Boxes, TestTube,
  FileText, Globe, History, Settings, LogOut, ChevronDown, Menu, X, Building2, Bell
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useI18n, languageNames } from '../lib/i18n';

// Sidebar navigation items in correct order
const navItems = [
  { path: 'overview', label: 'Overview', icon: LayoutDashboard },
  { path: 'upload', label: 'Data Upload', icon: Upload },
  { path: 'training', label: 'Training & Forecasting', icon: LineChart },
  // { path: 'drilldown', label: 'Drill-down Analytics', icon: MousePointerClick }, // Hidden - code preserved
  { path: 'combo-engine', label: 'Combo Engine', icon: Boxes },
  { path: 'kpi-testing', label: 'KPI & A/B Testing', icon: TestTube },
  { path: 'reports', label: 'Reports', icon: FileText },
  { path: 'notifications', label: 'Notifications', icon: Bell },
  // { path: 'federated', label: 'Federated Hub', icon: Globe }, // Hidden - code preserved for next session
  { path: 'activity', label: 'Activity Log', icon: History },
  { path: 'settings', label: 'Settings', icon: Settings },
];

export default function TenantDashboard() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, tenant, logout } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Verify tenant access
  useEffect(() => {
    if (tenant && tenant.id !== tenantId) {
      // User trying to access different tenant - redirect to their own
      navigate(`/tenant/${tenant.id}/overview`);
    }
  }, [tenant, tenantId, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const currentPath = location.pathname.split('/').pop();

  return (
    <div className="min-h-screen bg-slate-950 flex" data-testid="tenant-dashboard">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-slate-950 border-r border-slate-800 h-screen flex flex-col fixed left-0 top-0 z-40 transition-all duration-300`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-slate-800">
          <img 
            src="https://customer-assets.emergentagent.com/job_1e517678-33c0-4eb3-8a3b-3ca4dfedcd5f/artifacts/q7a98jzc_WhatsApp%20Image%202026-02-26%20at%2010.11.02.jpeg" 
            alt="B2B Intellica" 
            className="w-10 h-10 rounded-lg object-contain bg-white p-1 flex-shrink-0"
          />
          {sidebarOpen && (
            <span className="ml-3 font-bold text-lg text-white">
              B2B Intellica
            </span>
          )}
        </div>

        {/* Company Info */}
        {sidebarOpen && tenant && (
          <div className="p-4 border-b border-slate-800">
            <div className="flex items-center gap-3 p-3 bg-slate-900 rounded-lg">
              <Building2 className="w-5 h-5 text-cyan-500 flex-shrink-0" />
              <div className="truncate">
                <p className="text-white text-sm font-medium truncate">{tenant.company_name}</p>
                <p className="text-slate-500 text-xs font-mono">{tenant.registration_no}</p>
              </div>
            </div>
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
                className={`flex items-center gap-3 mx-2 my-1 px-3 py-2.5 rounded-lg transition-colors ${
                  isActive 
                    ? 'bg-cyan-600 text-white' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                data-testid={`nav-${item.path}`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span className="text-sm">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="h-12 flex items-center justify-center border-t border-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 ${sidebarOpen ? 'ml-64' : 'ml-16'} transition-all duration-300`}>
        {/* Top Bar */}
        <header className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 flex items-center px-6 justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-semibold text-white">
              {navItems.find(item => item.path === currentPath)?.label || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-32 bg-slate-900 border-slate-700 text-white" data-testid="language-selector">
                <Globe className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                {languages.map(lang => (
                  <SelectItem key={lang} value={lang} className="text-white hover:bg-slate-800">
                    {languageNames[lang]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 text-slate-400 hover:text-white">
                  <Avatar className="w-8 h-8">
                    <AvatarFallback className="bg-cyan-600 text-white text-sm">
                      {user?.name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline text-white">{user?.name}</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-slate-900 border-slate-700" align="end">
                <DropdownMenuItem className="text-white hover:bg-slate-800" onClick={() => navigate('/network-hub')}>
                  <LayoutDashboard className="w-4 h-4 mr-2" />
                  Network Hub
                </DropdownMenuItem>
                <DropdownMenuItem className="text-white hover:bg-slate-800" onClick={() => navigate('/common-hub')}>
                  <Globe className="w-4 h-4 mr-2" />
                  Common Hub
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-slate-700" />
                <DropdownMenuItem className="text-red-400 hover:bg-slate-800" onClick={handleLogout} data-testid="logout-btn">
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
