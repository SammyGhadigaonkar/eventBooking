import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, setAccessToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch('/auth/refresh', { method: 'POST' }, false)
      .then((res) => {
        if (!active) return;
        if (res.data.user?.role === 'ADMIN') {
          setAccessToken(res.data.accessToken);
          setAdmin(res.data.user);
        } else {
          setAccessToken(null);
          setAdmin(null);
        }
      })
      .catch(() => {
        if (active) {
          setAccessToken(null);
          setAdmin(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(email, password) {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }, false);
    if (res.data.user?.role !== 'ADMIN') {
      await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
      throw new Error('Administrator privileges are required to access this dashboard.');
    }
    setAccessToken(res.data.accessToken);
    setAdmin(res.data.user);
    return res.data.user;
  }

  async function logout() {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setAccessToken(null);
    setAdmin(null);
  }

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAdminAuth() {
  return useContext(AuthContext);
}
