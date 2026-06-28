import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]         = useState(null);
  const [accessToken, setAccess] = useState(() => localStorage.getItem('cf_access'));
  const [loading, setLoading]   = useState(true);

  // Attach token to every direct axios call (used for /api/auth/me on mount)
  useEffect(() => {
    const id = axios.interceptors.request.use((cfg) => {
      const t = localStorage.getItem('cf_access');
      if (t) cfg.headers.Authorization = `Bearer ${t}`;
      return cfg;
    });
    return () => axios.interceptors.request.eject(id);
  }, []);

  // Listen for session-expired events from the api.js interceptor
  useEffect(() => {
    const handler = () => {
      setUser(null);
      setAccess(null);
    };
    window.addEventListener('cf:session-expired', handler);
    return () => window.removeEventListener('cf:session-expired', handler);
  }, []);

  // On mount: validate stored token
  useEffect(() => {
    const token = localStorage.getItem('cf_access');
    if (!token) { setLoading(false); return; }

    axios.get(`${BASE}/api/auth/me`)
      .then((res) => setUser(res.data.data))
      .catch(() => {
        localStorage.removeItem('cf_access');
        localStorage.removeItem('cf_refresh');
        setAccess(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const _store = (tokens, userData) => {
    localStorage.setItem('cf_access', tokens.accessToken);
    localStorage.setItem('cf_refresh', tokens.refreshToken);
    setAccess(tokens.accessToken);
    setUser(userData);
  };

  const register = useCallback(async (name, email, password) => {
    const res = await axios.post(`${BASE}/api/auth/register`, { name, email, password });
    _store(res.data.data, res.data.data.user);
    return res.data.data.user;
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await axios.post(`${BASE}/api/auth/login`, { email, password });
    _store(res.data.data, res.data.data.user);
    return res.data.data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('cf_access');
    localStorage.removeItem('cf_refresh');
    setUser(null);
    setAccess(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, accessToken, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
