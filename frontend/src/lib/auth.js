import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('b2b-intellica-token'));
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
      
      // Restore tenant from localStorage
      const savedTenant = localStorage.getItem('b2b-intellica-tenant');
      if (savedTenant) {
        setTenant(JSON.parse(savedTenant));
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
    setTenant(authData.tenant);
    localStorage.setItem('b2b-intellica-token', authData.token);
    localStorage.setItem('b2b-intellica-tenant', JSON.stringify(authData.tenant));
    axios.defaults.headers.common['Authorization'] = `Bearer ${authData.token}`;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    setTenant(null);
    localStorage.removeItem('b2b-intellica-token');
    localStorage.removeItem('b2b-intellica-tenant');
    delete axios.defaults.headers.common['Authorization'];
  };

  // ZKP helper - generate proof from private key
  const generateProof = (challenge, privateKey) => {
    // Simulated ZKP proof generation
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
    // Convert to hex string and extend to 64 chars
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    return (hex + hex + hex + hex + hex + hex + hex + hex).substring(0, 64);
  };

  return (
    <AuthContext.Provider value={{
      user,
      tenant,
      token,
      loading,
      login,
      logout,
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
