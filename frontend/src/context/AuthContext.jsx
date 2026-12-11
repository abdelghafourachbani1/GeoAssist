import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import apiClient, {
  registerUnauthorizedHandler,
  setAccessToken,
} from '../api/client.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'geoassist_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) return;
    setAccessToken(storedToken);
    apiClient
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => logout())
      .finally(() => setInitializing(false));
  }, [logout]);

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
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
      if (token) localStorage.setItem(TOKEN_KEY, token);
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
      initializing,
      login,
      logout,
      updateUser,
    }),
    [user, loading, initializing, login, logout, updateUser]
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