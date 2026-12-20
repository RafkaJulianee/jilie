import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TOKEN_STORAGE_KEY } from '../api/client';
import { authApi } from '../api/services';

const USER_STORAGE_KEY = 'jilie_user';
const AuthContext = createContext(null);

function readCachedUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors.
  }
}

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUserState] = useState(() => (localStorage.getItem(TOKEN_STORAGE_KEY) ? readCachedUser() : null));
  const [loading, setLoading] = useState(() => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    return Boolean(savedToken && !readCachedUser());
  });

  const setUser = useCallback((nextUser) => {
    setUserState((prev) => {
      const resolved = typeof nextUser === 'function' ? nextUser(prev) : nextUser;
      writeCachedUser(resolved);
      return resolved;
    });
  }, []);

  const setToken = useCallback((nextToken) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      setTokenState(nextToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      setTokenState(null);
      setUserState(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await authApi.me();
      setUser(data.user);
      return data.user;
    } catch (err) {
      const status = err?.response?.status;
      // Only clear saved credentials when the server explicitly rejects the token.
      if (status === 401 || status === 403) {
        setToken(null);
        return null;
      }
      return readCachedUser();
    } finally {
      setLoading(false);
    }
  }, [setToken, setUser]);

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token, refreshUser]);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, [setToken, setUser]);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    setToken(data.token);
    setUser(data.user);
    return data;
  }, [setToken, setUser]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if the token was already revoked server-side.
    } finally {
      setToken(null);
    }
  }, [setToken]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    setUser,
    setToken,
    refreshUser,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
