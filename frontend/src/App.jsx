import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./lib/auth.jsx";
import { I18nProvider } from "./lib/i18n.jsx";

// Pages
import LandingPage from "./pages/LandingPage";
import AuthPortal from "./pages/AuthPortal";
import NetworkHub from "./pages/NetworkHub";
import CommonHub from "./pages/CommonHub";
import TenantDashboard from "./pages/TenantDashboard";
import Overview from "./pages/tenant/Overview";
import DataUpload from "./pages/tenant/DataUpload";
import Training from "./pages/tenant/Training";
import Experiments from "./pages/tenant/Experiments";
import Drilldown from "./pages/tenant/Drilldown";
import ComboEngine from "./pages/tenant/ComboEngine";
import KPITesting from "./pages/tenant/KPITesting";
import Reports from "./pages/tenant/Reports";
import FederatedHub from "./pages/tenant/FederatedHub";
import Activity from "./pages/tenant/Activity";
import Settings from "./pages/tenant/Settings";

import "./App.css";

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  
  return children;
}

// Public Route wrapper
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }
  
  if (isAuthenticated) {
    return <Navigate to="/network-hub" replace />;
  }
  
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
      <Route path="/auth" element={<PublicRoute><AuthPortal /></PublicRoute>} />
      
      {/* Protected routes */}
      <Route path="/network-hub" element={<ProtectedRoute><NetworkHub /></ProtectedRoute>} />
      <Route path="/common-hub" element={<ProtectedRoute><CommonHub /></ProtectedRoute>} />
      
      {/* Tenant dashboard routes */}
      <Route path="/tenant/:tenantId" element={<ProtectedRoute><TenantDashboard /></ProtectedRoute>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<Overview />} />
        <Route path="upload" element={<DataUpload />} />
        <Route path="training" element={<Training />} />
        <Route path="experiments" element={<Experiments />} />
        <Route path="drilldown" element={<Drilldown />} />
        <Route path="combo-engine" element={<ComboEngine />} />
        <Route path="kpi-testing" element={<KPITesting />} />
        <Route path="reports" element={<Reports />} />
        <Route path="federated" element={<FederatedHub />} />
        <Route path="activity" element={<Activity />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster position="top-right" richColors />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}

export default App;
