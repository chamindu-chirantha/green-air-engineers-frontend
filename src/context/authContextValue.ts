import { createContext, useContext } from 'react';

export interface OwnerUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthContextValue {
  owner: OwnerUser | null;
  initialized: boolean | null;
  loading: boolean;
  connectionError: string | null;
  login: (email: string, password: string) => Promise<void>;
  registerFirstOwner: (name: string, email: string, password: string) => Promise<void>;
  updateProfileName: (name: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
