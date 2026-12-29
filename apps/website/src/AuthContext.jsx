import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, setAccessToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch('/auth/refresh', { method: 'POST' }, false)
      .then((res) => {
        if (!active) return;
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
      })
      .catch(() => {
        if (active) {
          setAccessToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(payload) {
    const res = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(payload) }, false);
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(payload) {
    const res = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }, false);
    setAccessToken(res.data.accessToken);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setAccessToken(null);
    setUser(null);
  }

  async function refreshUser() {
    const res = await apiFetch('/users/me');
    setUser(res.data);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
