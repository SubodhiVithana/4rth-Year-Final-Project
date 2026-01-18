import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('b2b-intellica-token'));
  const [tenants, setTenants] = useState([]);
  const [currentTenant, setCurrentTenant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(`${API}/user/profile`);
      setUser(response.data);
      
      const tenantsResponse = await axios.get(`${API}/tenants`);
      setTenants(tenantsResponse.data.tenants || []);
      
      // Set current tenant from localStorage or first tenant
      const savedTenant = localStorage.getItem('b2b-intellica-tenant');
      if (savedTenant) {
        const tenant = tenantsResponse.data.tenants?.find(t => t.id === savedTenant);
        if (tenant) setCurrentTenant(tenant);
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (authData) => {
    setToken(authData.token);
    setUser(authData.user);
    setTenants(authData.tenants || []);
    localStorage.setItem('b2b-intellica-token', authData.token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${authData.token}`;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setTenants([]);
    setCurrentTenant(null);
    localStorage.removeItem('b2b-intellica-token');
    localStorage.removeItem('b2b-intellica-tenant');
    delete axios.defaults.headers.common['Authorization'];
  };

  const selectTenant = (tenant) => {
    setCurrentTenant(tenant);
    localStorage.setItem('b2b-intellica-tenant', tenant.id);
  };

  // ZKP helper functions
  const generateProof = (challenge, privateKey) => {
    // Simulated ZKP proof generation
    // In production, this would use actual cryptographic operations
    const publicKey = hashString(privateKey);
    return hashString(challenge + publicKey).substring(0, 32);
  };

  const hashString = (str) => {
    // Simple hash for demo (in production use crypto library)
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    // Convert to hex string
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    // Extend to 64 chars
    return (hex + hex + hex + hex + hex + hex + hex + hex).substring(0, 64);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      tenants,
      currentTenant,
      loading,
      login,
      logout,
      selectTenant,
      generateProof,
      isAuthenticated: !!token && !!user
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
