import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import type { AuthUseCases } from '../application/auth-use-cases';
import { AuthError, type AppUser } from '../domain/auth';
import { authErrorMessage } from './auth-error-message';

type SessionState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'authenticated'; user: AppUser }
  | { status: 'error'; message: string };

type SessionContextValue = {
  state: SessionState;
  initialized: boolean;
  signIn: AuthUseCases['signIn'];
  registerClient: AuthUseCases['registerClient'];
  signOut: AuthUseCases['signOut'];
  retry: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({
  auth,
  children,
}: PropsWithChildren<{ auth: AuthUseCases }>) {
  const [state, setState] = useState<SessionState>({ status: 'loading' });
  const [initialized, setInitialized] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let identity: string | null | undefined;
    let version = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;

    const settle = (next: SessionState) => {
      setState(next);
      setInitialized(true);
    };

    try {
      unsubscribe = auth.observeIdentity((userId) => {
        if (userId === identity) return;
        identity = userId;
        const requestVersion = ++version;
        clearTimeout(timer);

        if (!userId) {
          settle({ status: 'guest' });
          return;
        }

        setState({ status: 'loading' });
        // Profile reads call back into the SDK. Run them after the auth callback returns.
        timer = setTimeout(async () => {
          try {
            const user = await auth.restoreSession();
            if (requestVersion !== version) return;
            if (user?.id !== userId) throw new AuthError('profile-unavailable');
            settle({ status: 'authenticated', user });
          } catch (error) {
            if (requestVersion === version) {
              settle({ status: 'error', message: authErrorMessage(error) });
            }
          }
        }, 0);
      });
    } catch (error) {
      settle({ status: 'error', message: authErrorMessage(error) });
    }

    return () => {
      version++;
      clearTimeout(timer);
      unsubscribe?.();
    };
  }, [auth, attempt]);

  return (
    <SessionContext.Provider value={{
      state,
      initialized,
      signIn: auth.signIn,
      registerClient: auth.registerClient,
      signOut: auth.signOut,
      retry: () => {
        setState({ status: 'loading' });
        setAttempt((value) => value + 1);
      },
    }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('SessionProvider is required.');
  return session;
}
