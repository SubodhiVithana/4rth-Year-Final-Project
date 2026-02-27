/**
 * =============================================================================
 * AUTHENTICATION CONTEXT
 * =============================================================================
 * 
 * Manages user authentication state and ZKP-based login functionality.
 * 
 * Features:
 *   - Token-based authentication with localStorage persistence
 *   - Zero-Knowledge Proof (ZKP) simulation for secure login
 *   - 6-hour active session (no auto-logout while browsing)
 *   - Manual logout only
 * 
 * =============================================================================
 */

import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API = `${import.meta.env.VITE_BACKEND_URL}/api`;

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('b2b-intellica-token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      restoreSession();
    } else {
      setLoading(false);
    }
  }, [token]);

  /**
   * Restore session from localStorage.
   * Does NOT call API to validate - trusts localStorage for 6 hours.
   * Only validates token on actual API calls.
   */
  const restoreSession = async () => {
    try {
      // First, try to restore from localStorage (instant, no API call)
      const savedUser = localStorage.getItem('b2b-intellica-user');
      const savedTenant = localStorage.getItem('b2b-intellica-tenant');
      const savedTime = localStorage.getItem('b2b-intellica-login-time');
      
      // Check if session is still valid (6 hours = 21600000 ms)
      const SESSION_DURATION = 6 * 60 * 60 * 1000; // 6 hours in milliseconds
      const loginTime = savedTime ? parseInt(savedTime) : 0;
      const now = Date.now();
      
      if (savedUser && savedTenant && (now - loginTime) < SESSION_DURATION) {
        // Session is valid, restore from localStorage without API call
        setUser(JSON.parse(savedUser));
        setTenant(JSON.parse(savedTenant));
        setLoading(false);
        return;
      }
      
      // Session expired or no saved data - try to validate with API
      if (savedUser && savedTenant) {
        // Try to validate token with a simple API call
        try {
          const response = await axios.get(`${API}/user/profile`);
          setUser(response.data);
          setTenant(JSON.parse(savedTenant));
          // Refresh the login time
          localStorage.setItem('b2b-intellica-login-time', Date.now().toString());
        } catch (error) {
          // Only logout on 401/403, keep session for other errors
          if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            logout();
          } else {
            // Network error or server down - keep the session
            setUser(JSON.parse(savedUser));
            setTenant(JSON.parse(savedTenant));
          }
        }
      }
    } catch (error) {
      console.error('Session restore error:', error);
      // Don't logout on errors - let user continue
    } finally {
      setLoading(false);
    }
  };

  /**
   * Login user with authentication data from ZKP verification.
   * Stores credentials in localStorage for 6-hour session persistence.
   */
  const login = async (authData) => {
    setToken(authData.token);
    setUser(authData.user);
    setTenant(authData.tenant);
    localStorage.setItem('b2b-intellica-token', authData.token);
    localStorage.setItem('b2b-intellica-user', JSON.stringify(authData.user));
    localStorage.setItem('b2b-intellica-tenant', JSON.stringify(authData.tenant));
    localStorage.setItem('b2b-intellica-login-time', Date.now().toString());
    axios.defaults.headers.common['Authorization'] = `Bearer ${authData.token}`;
  };

  /**
   * Logout user and clear all stored credentials.
   * This is the ONLY way to end a session (manual logout).
   */
  const logout = () => {
    setToken(null);
    setUser(null);
    setTenant(null);
    localStorage.removeItem('b2b-intellica-token');
    localStorage.removeItem('b2b-intellica-user');
    localStorage.removeItem('b2b-intellica-tenant');
    localStorage.removeItem('b2b-intellica-login-time');
    delete axios.defaults.headers.common['Authorization'];
  };

  /**
   * Generate ZKP proof from private key.
   * Uses SHA256 hashing to simulate zero-knowledge proof.
   */
  const generateProof = (challenge, privateKey) => {
    const publicKey = sha256(privateKey);
    return sha256(challenge + publicKey).substring(0, 32);
  };

  /**
   * SHA256 implementation that matches backend hashlib.sha256.
   */
  const sha256 = (str) => {
    const encoder = new TextEncoder();
    const data = encoder.encode(str);
    
    const rotateRight = (n, x) => (x >>> n) | (x << (32 - n));
    const ch = (x, y, z) => (x & y) ^ (~x & z);
    const maj = (x, y, z) => (x & y) ^ (x & z) ^ (y & z);
    const sigma0 = (x) => rotateRight(2, x) ^ rotateRight(13, x) ^ rotateRight(22, x);
    const sigma1 = (x) => rotateRight(6, x) ^ rotateRight(11, x) ^ rotateRight(25, x);
    const gamma0 = (x) => rotateRight(7, x) ^ rotateRight(18, x) ^ (x >>> 3);
    const gamma1 = (x) => rotateRight(17, x) ^ rotateRight(19, x) ^ (x >>> 10);
    
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    
    const msgLen = data.length;
    const bitLen = msgLen * 8;
    const paddedLen = Math.ceil((msgLen + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(data);
    padded[msgLen] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 4, bitLen, false);
    
    for (let i = 0; i < paddedLen; i += 64) {
      const W = new Uint32Array(64);
      for (let j = 0; j < 16; j++) {
        W[j] = view.getUint32(i + j * 4, false);
      }
      for (let j = 16; j < 64; j++) {
        W[j] = (gamma1(W[j - 2]) + W[j - 7] + gamma0(W[j - 15]) + W[j - 16]) >>> 0;
      }
      
      let [a, b, c, d, e, f, g, h] = H;
      
      for (let j = 0; j < 64; j++) {
        const T1 = (h + sigma1(e) + ch(e, f, g) + K[j] + W[j]) >>> 0;
        const T2 = (sigma0(a) + maj(a, b, c)) >>> 0;
        h = g;
        g = f;
        f = e;
        e = (d + T1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (T1 + T2) >>> 0;
      }
      
      H[0] = (H[0] + a) >>> 0;
      H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0;
      H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0;
      H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0;
      H[7] = (H[7] + h) >>> 0;
    }
    
    return H.map(x => x.toString(16).padStart(8, '0')).join('');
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
      isAuthenticated: !!token && (!!user || !!localStorage.getItem('b2b-intellica-user'))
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
