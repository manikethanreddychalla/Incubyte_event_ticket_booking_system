import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { createApiClient, type ApiClient } from '../api/client';
import { sessionStore, type Session, type User } from './session';

type AuthContextValue = {
  user: User | null;
  isAdmin: boolean;
  /** API client that sends the current token and logs out on 401. */
  api: ApiClient;
  login: (email: string, password: string) => Promise<void>;
  /** Creates the account, then signs in with the same credentials. */
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children, baseUrl }: { children: ReactNode; baseUrl: string }) {
  const [session, setSession] = useState<Session | null>(() => sessionStore.load());
  // The client reads the token through a ref, so it never holds a stale one.
  const tokenRef = useRef<string | null>(session?.token ?? null);

  const logout = useCallback(() => {
    sessionStore.clear();
    tokenRef.current = null;
    setSession(null);
  }, []);

  const api = useMemo(
    () => createApiClient({ baseUrl, getToken: () => tokenRef.current, onUnauthorized: logout }),
    [baseUrl, logout],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await api.post<Session>('/api/auth/login', { email, password });
      sessionStore.save(next);
      tokenRef.current = next.token;
      setSession(next);
    },
    [api],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api.post('/api/auth/register', { name, email, password });
      await login(email, password);
    },
    [api, login],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, isAdmin: session?.user.role === 'ADMIN', api, login, register, logout }),
    [session, api, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
