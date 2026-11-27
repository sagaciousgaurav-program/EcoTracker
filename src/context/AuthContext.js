import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, setUnauthorizedHandler } from '../services/api';
import { saveToken, getToken, clearToken, getOnboarded, setOnboarded } from '../services/storage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch (_e) {
      // Ignore network errors during logout
    }
    await clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken();
      setUser(null);
    });
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [onboarded, token] = await Promise.all([getOnboarded(), getToken()]);
        setHasOnboarded(onboarded);
        if (token) {
          const res = await api.auth.me();
          setUser(res.data.user);
        }
      } catch (_err) {
        await clearToken();
        setUser(null);
      } finally {
        setInitializing(false);
      }
    })();
  }, []);

  const completeOnboarding = useCallback(async () => {
    await setOnboarded();
    setHasOnboarded(true);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await api.auth.login({ email, password });
    await saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async ({ name, email, password, confirmPassword }) => {
    const res = await api.auth.register({ name, email, password, confirmPassword });
    await saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.auth.me();
      setUser(res.data.user);
      return res.data.user;
    } catch (_e) {
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        initializing,
        hasOnboarded,
        completeOnboarding,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
