import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiRequest } from '../lib/api';
import { AuthContext, type OwnerUser } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [owner, setOwner] = useState<OwnerUser | null>(null);
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const loadAuthState = useCallback(async () => {
    try {
      const status = await apiRequest<{ initialized: boolean }>('/api/auth/status');
      setInitialized(status.initialized);

      if (!status.initialized) {
        setOwner(null);
        setConnectionError(null);
        return;
      }

      try {
        const me = await apiRequest<{ owner: OwnerUser }>('/api/auth/me');
        setOwner(me.owner);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setOwner(null);
        } else {
          throw err;
        }
      }
      setConnectionError(null);
    } catch {
      setConnectionError(
        'Cannot reach the AC Care backend server. Ensure it is running locally.',
      );
      setOwner(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setLoading(true);
    setConnectionError(null);
    await loadAuthState();
  }, [loadAuthState]);

  useEffect(() => {
    void loadAuthState();
  }, [loadAuthState]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ owner: OwnerUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setInitialized(true);
    setOwner(data.owner);
  }, []);

  const registerFirstOwner = useCallback(
    async (name: string, email: string, password: string) => {
      await apiRequest<{ message?: string; owner: OwnerUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
      setInitialized(true);
      setOwner(null);
    },
    [],
  );

  const updateProfileName = useCallback(async (name: string) => {
    const data = await apiRequest<{ owner: OwnerUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    setOwner(data.owner);
  }, []);

  const logout = useCallback(async () => {
    await apiRequest<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
    setOwner(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        owner,
        initialized,
        loading,
        connectionError,
        login,
        registerFirstOwner,
        updateProfileName,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
