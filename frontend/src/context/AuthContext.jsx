import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, {
  registerUnauthorizedHandler,
  setAccessToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const logout = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
    });
  }, []);

  const login = useCallback(async ({ email, motDePasse }) => {
    setLoading(true);
    try {
      const { data } = await apiClient.post('/auth/login', {
        email: email.trim(),
        motDePasse,
      });

      const token = data.token || data.accessToken || null;
      const loggedUser = data.user || data.utilisateur || null;

      setAccessToken(token);
      setUser(loggedUser);
      return loggedUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      role: user?.role || null,
      isAuthenticated: Boolean(user),
      loading,
      login,
      logout,
    }),
    [user, loading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}