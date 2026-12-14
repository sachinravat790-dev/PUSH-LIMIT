import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  registerRefreshHandler,
  setInMemoryAccessToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const applySession = useCallback((token, nextUser) => {
    setInMemoryAccessToken(token);
    setAccessToken(token || null);
    setUser(nextUser || null);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiRequest(
        '/api/auth/refresh',
        { method: 'POST', body: {} },
        { skipAuthRefresh: true }
      );
      const token = res?.data?.accessToken;
      const nextUser = res?.data?.user;
      if (token && nextUser) {
        applySession(token, nextUser);
        return token;
      }
      applySession(null, null);
      return null;
    } catch {
      applySession(null, null);
      return null;
    }
  }, [applySession]);

  useEffect(() => {
    registerRefreshHandler(refreshSession);
    refreshSession().finally(() => setAuthReady(true));
  }, [refreshSession]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST', body: {} }, { skipAuthRefresh: true });
    } catch {
      // Ignore network errors on logout and clear local session state
    } finally {
      applySession(null, null);
    }
  }, [applySession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isAuthenticated: Boolean(user && accessToken),
        authReady,
        applySession,
        setUser,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
