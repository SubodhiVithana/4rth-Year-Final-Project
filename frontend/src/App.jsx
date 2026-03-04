/**
 * =============================================================================
 * B2B INTELLICA - MAIN APPLICATION COMPONENT
 * =============================================================================
 * 
 * Project: B2B Intellica Research Application
 * Purpose: Federated BI Platform for Sri Lankan Manufacturing Companies
 * Version: 2.0.0
 * 
 * Description:
 *   This is the main entry point for the B2B Intellica React application.
 *   It sets up routing, authentication context, and internationalization.
 * 
 * Architecture:
 *   - React 18 with functional components
 *   - React Router v6 for navigation
 *   - Context API for state management (Auth, i18n)
 *   - Tailwind CSS for styling
 * 
 * Route Structure:
 *   /                    - Landing page (public)
 *   /auth                - Login/Signup portal (public)
 *   /network-hub         - Network overview (protected)
 *   /common-hub          - Shared analytics (protected)
 *   /tenant/:tenantId/*  - Tenant-specific dashboard (protected)
 * 
 * =============================================================================
 */

// ==============================================================================
// IMPORTS - React Core & Routing
// ==============================================================================
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import { AuthProvider, useAuth } from "./lib/auth.jsx";
import { I18nProvider } from "./lib/i18n.jsx";

// ==============================================================================
// IMPORTS - Page Components
// ==============================================================================
// Public Pages
import LandingPage from "./pages/LandingPage";
import AuthPortal from "./pages/AuthPortal";
import RecoveryPage from "./pages/RecoveryPage";

// Hub Pages (Authenticated)
import NetworkHub from "./pages/NetworkHub";
import CommonHub from "./pages/CommonHub";

// Tenant Dashboard & Sub-pages
import TenantDashboard from "./pages/TenantDashboard";
import Overview from "./pages/tenant/Overview";
import DataUpload from "./pages/tenant/DataUpload";
import Training from "./pages/tenant/Training";
import Drilldown from "./pages/tenant/Drilldown";
import ComboEngine from "./pages/tenant/ComboEngine";
import KPITesting from "./pages/tenant/KPITesting";
import Reports from "./pages/tenant/Reports";
import FederatedHub from "./pages/tenant/FederatedHub";
import Notifications from "./pages/tenant/Notifications";
import Activity from "./pages/tenant/Activity";
import Settings from "./pages/tenant/Settings";

// Global Styles
import "./App.css";

// ==============================================================================
// ROUTE PROTECTION COMPONENTS
// ==============================================================================

/**
 * ProtectedRoute Component
 * 
 * Wraps routes that require authentication.
 * Redirects to /auth if user is not logged in.
 * Shows loading state while checking authentication.
 * 
 * @param {Object} props - Component props
 * @param {ReactNode} props.children - Child components to render if authenticated
 * @returns {ReactNode} Protected content or redirect
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  // Show loading spinner while checking auth status
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }
  
  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  
  return children;
}

/**
 * PublicRoute Component
 * 
 * Wraps routes that should only be accessible to non-authenticated users.
 * Redirects to /network-hub if user is already logged in.
 * 
 * @param {Object} props - Component props
 * @param {ReactNode} props.children - Child components to render if not authenticated
 * @returns {ReactNode} Public content or redirect
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  // Show loading spinner while checking auth status
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }
  
  // Redirect to dashboard if already authenticated
  if (isAuthenticated) {
    return <Navigate to="/network-hub" replace />;
  }
  
  return children;
}

// ==============================================================================
// ROUTE CONFIGURATION
// ==============================================================================

/**
 * AppRoutes Component
 * 
 * Defines all application routes with proper protection.
 * Uses nested routes for tenant dashboard sub-pages.
 * 
 * Route Categories:
 * 1. Public Routes - Accessible without login
 * 2. Protected Routes - Require authentication
 * 3. Tenant Routes - Nested under /tenant/:tenantId
 */
function AppRoutes() {
  return (
    <Routes>
      {/* ========== PUBLIC ROUTES ========== */}
      {/* Landing page - marketing/info page */}
      <Route path="/" element={<PublicRoute><LandingPage /></PublicRoute>} />
      
      {/* Authentication portal - login, signup, password recovery */}
      <Route path="/auth" element={<PublicRoute><AuthPortal /></PublicRoute>} />
      <Route path="/recovery" element={<PublicRoute><RecoveryPage /></PublicRoute>} />
      
      {/* ========== PROTECTED ROUTES ========== */}
      {/* Network Hub - overview of all tenants and global analytics */}
      <Route path="/network-hub" element={<ProtectedRoute><NetworkHub /></ProtectedRoute>} />
      
      {/* Common Hub - shared insights across network */}
      <Route path="/common-hub" element={<ProtectedRoute><CommonHub /></ProtectedRoute>} />
      
      {/* ========== TENANT DASHBOARD ROUTES ========== */}
      {/* Nested routes under tenant dashboard layout */}
      <Route path="/tenant/:tenantId" element={<ProtectedRoute><TenantDashboard /></ProtectedRoute>}>
        {/* Default redirect to overview */}
        <Route index element={<Navigate to="overview" replace />} />
        
        {/* Core Analytics */}
        <Route path="overview" element={<Overview />} />
        {/* <Route path="drilldown" element={<Drilldown />} /> */} {/* Hidden - code preserved */}
        
        {/* Data Management */}
        <Route path="upload" element={<DataUpload />} />
        
        {/* Machine Learning */}
        <Route path="training" element={<Training />} />
        
        {/* Advanced Analytics */}
        <Route path="combo-engine" element={<ComboEngine />} />
        <Route path="kpi-testing" element={<KPITesting />} />
        
        {/* Reporting */}
        <Route path="reports" element={<Reports />} />
        
        {/* Notifications */}
        <Route path="notifications" element={<Notifications />} />
        
        {/* Federated Learning - Hidden for now, code preserved for next session */}
        {/* <Route path="federated" element={<FederatedHub />} /> */}
        
        {/* System */}
        <Route path="activity" element={<Activity />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      
      {/* ========== FALLBACK ROUTE ========== */}
      {/* Catch-all redirect to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// ==============================================================================
// MAIN APPLICATION COMPONENT
// ==============================================================================

/**
 * App Component
 * 
 * Root component that sets up all providers and renders the application.
 * 
 * Provider Hierarchy:
 * 1. I18nProvider - Internationalization context
 * 2. AuthProvider - Authentication state and methods
 * 3. BrowserRouter - React Router context
 * 4. Toaster - Toast notifications
 */
function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
          {/* Toast notifications positioned at top-right */}
          <Toaster position="top-right" richColors />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}

export default App;
