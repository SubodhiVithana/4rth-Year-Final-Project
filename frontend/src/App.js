import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./lib/auth";
import { I18nProvider } from "./lib/i18n";

// Pages
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import RecoveryPage from "./pages/RecoveryPage";
import CommonDashboard from "./pages/CommonDashboard";
import TenantSelector from "./pages/TenantSelector";
import TenantDashboard from "./pages/TenantDashboard";
import Overview from "./pages/tenant/Overview";
import Drilldown from "./pages/tenant/Drilldown";
import Upload from "./pages/tenant/Upload";
import Forecasting from "./pages/tenant/Forecasting";
import Reports from "./pages/tenant/Reports";
import Activity from "./pages/tenant/Activity";
import Settings from "./pages/tenant/Settings";

import "./App.css";

// Protected Route wrapper
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
}

// Public Route wrapper (redirects to dashboard if authenticated)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }
  
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
      <Route path="/recovery" element={<PublicRoute><RecoveryPage /></PublicRoute>} />
      
      {/* Protected routes */}
      <Route path="/dashboard" element={<ProtectedRoute><CommonDashboard /></ProtectedRoute>} />
      <Route path="/select-tenant" element={<ProtectedRoute><TenantSelector /></ProtectedRoute>} />
      
      {/* Tenant dashboard routes */}
      <Route path="/tenant/:tenantId" element={<ProtectedRoute><TenantDashboard /></ProtectedRoute>}>
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<Overview />} />
        <Route path="drilldown" element={<Drilldown />} />
        <Route path="upload" element={<Upload />} />
        <Route path="forecasting" element={<Forecasting />} />
        <Route path="reports" element={<Reports />} />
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
