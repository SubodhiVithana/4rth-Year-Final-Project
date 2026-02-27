/**
 * =============================================================================
 * APPLICATION ENTRY POINT
 * =============================================================================
 * 
 * Main entry file that bootstraps the React application.
 * Sets up axios interceptors for global error handling.
 * 
 * =============================================================================
 */

import React from "react";
import ReactDOM from "react-dom/client";
import axios from "axios";
import "@/index.css";
import App from "@/App.jsx";

/**
 * Global Axios Request Interceptor
 * 
 * Ensures token is always attached to requests from localStorage.
 * This prevents session loss during page navigation or uploads.
 */
axios.interceptors.request.use(
  (config) => {
    // Always get fresh token from localStorage
    const token = localStorage.getItem('b2b-intellica-token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Global Axios Response Interceptor
 * 
 * Handles API errors gracefully without disrupting the user experience.
 * - Network errors: Keeps session, shows temporary error
 * - 401 (Token expired): This is the ONLY case that should logout
 * - 403 (Access denied): Does NOT logout - just shows error
 * - 5xx errors: Server issues, keeps session
 * - Upload errors: Never logout during uploads
 * 
 * On successful API calls, refreshes the login time to extend session.
 */
axios.interceptors.response.use(
  (response) => {
    // On successful API call, refresh the login time (extends session activity)
    const loginTime = localStorage.getItem('b2b-intellica-login-time');
    if (loginTime) {
      // Update login time on every successful request to keep session fresh
      localStorage.setItem('b2b-intellica-login-time', Date.now().toString());
    }
    return response;
  },
  (error) => {
    // Network error - keep session
    if (!error.response) {
      console.warn('Network error or server unreachable:', error.message);
      return Promise.reject(error);
    }
    
    // Only logout on 401 with explicit token expiry message
    if (error.response.status === 401) {
      const errorDetail = error.response.data?.detail || '';
      // Only clear token if it's actually expired or invalid
      if (errorDetail.includes('expired') || errorDetail.includes('Invalid token')) {
        console.log('Token expired - clearing session');
        localStorage.removeItem('b2b-intellica-token');
        localStorage.removeItem('b2b-intellica-user');
        localStorage.removeItem('b2b-intellica-tenant');
        localStorage.removeItem('b2b-intellica-login-time');
        // Reload to trigger login redirect
        window.location.href = '/auth';
      }
    }
    
    // For all other errors (403, 500, etc.), keep the session
    return Promise.reject(error);
  }
);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
