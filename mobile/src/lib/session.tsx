import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import * as api from './api';

interface Session {
  loading: boolean;
  signedIn: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: object) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    api.setSessionExpiredHandler(() => setSignedIn(false));
    api.getAccessToken().then((token) => {
      setSignedIn(!!token);
      setLoading(false);
    });
  }, []);

  const value: Session = {
    loading,
    signedIn,
    signIn: async (email, password) => {
      await api.login(email, password);
      setSignedIn(true);
    },
    signUp: async (data) => {
      await api.register(data);
      setSignedIn(true);
    },
    signOut: async () => {
      await api.clearTokens();
      setSignedIn(false);
    },
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside SessionProvider');
  return session;
}
