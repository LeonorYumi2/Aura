import { createContext, use, useCallback, useEffect, useState, type PropsWithChildren } from 'react';

import type { AuthUseCases } from '../application/auth-use-cases';
import { AuthError, type AppUser } from '../domain/auth';
import { authErrorMessage } from './auth-error-message';

type SessionState =
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'authenticated'; user: AppUser }
  | { status: 'error'; message: string };

type LoginWelcome = { status: 'pending' } | { status: 'ready'; userId: string };

type FarewellUser = Pick<AppUser, 'displayName' | 'role'>;
type LogoutFarewell =
  | { status: 'pending' | 'ready'; user: FarewellUser }
  | { status: 'complete' };

type SessionContextValue = {
  logoutFarewell: LogoutFarewell | null;
  finishLogoutFarewell: () => void;
  clearLogoutFarewell: () => void;
  signOutWithFarewell: () => Promise<void>;
  loginWelcome: LoginWelcome | null;
  finishLoginWelcome: () => void;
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
  const [loginWelcome, setLoginWelcome] = useState<LoginWelcome | null>(null);
  const finishLoginWelcome = useCallback(() => setLoginWelcome(null), []);

  const [logoutFarewell, setLogoutFarewell] = useState<LogoutFarewell | null>(null);
  const finishLogoutFarewell = useCallback(() => {
    setLogoutFarewell((current) => current?.status === 'ready' ? { status: 'complete' } : current);
  }, []);
  const clearLogoutFarewell = useCallback(() => {
    setLogoutFarewell((current) => current?.status === 'complete' ? null : current);
  }, []);

  async function signOutWithFarewell() {
    if (state.status !== 'authenticated') return;
    const { id, displayName, role } = state.user;
    const pending = { status: 'pending', user: { displayName, role } } as const;
    setLogoutFarewell(pending);

    try {
      await auth.signOut();
      // The auth observer normally blocks private routes first. Also close them
      // when the operation succeeds before the observer delivers its event.
      setState((current) => current.status === 'authenticated' && current.user.id === id
        ? { status: 'guest' }
        : current);
      setLogoutFarewell((current) => current === pending
        ? { status: 'ready', user: pending.user }
        : current);
    } catch (error) {
      setLogoutFarewell((current) => current === pending ? null : current);
      throw error;
    }
  }

  const signIn: AuthUseCases['signIn'] = async (credentials) => {
    const pending = { status: 'pending' } as const;
    setLoginWelcome(pending);
    try {
      const user = await auth.signIn(credentials);
      setLoginWelcome((current) => current === pending ? { status: 'ready', userId: user.id } : current);
      return user;
    } catch (error) {
      setLoginWelcome((current) => current === pending ? null : current);
      throw error;
    }
  };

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
          setLoginWelcome(null);
          settle({ status: 'guest' });
          return;
        }

        setLogoutFarewell(null);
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
              setLoginWelcome(null);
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
      logoutFarewell,
      finishLogoutFarewell,
      clearLogoutFarewell,
      signOutWithFarewell,
      loginWelcome,
      finishLoginWelcome,
      signIn,
      registerClient: auth.registerClient,
      signOut: auth.signOut,
      retry: () => {
        setLogoutFarewell(null);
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
