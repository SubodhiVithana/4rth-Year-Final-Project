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
 * Global Axios Error Interceptor
 * 
 * Handles API errors gracefully without disrupting the user experience.
 * - Network errors: Shows temporary error, doesn't logout
 * - 401/403: Triggers logout (handled by auth context)
 * - 5xx errors: Server issues, doesn't logout
 */
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // Don't throw error for network issues during initial load
    if (!error.response) {
      console.warn('Network error or server unreachable:', error.message);
    }
    return Promise.reject(error);
  }
);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
