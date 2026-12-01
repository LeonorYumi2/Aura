import { appwriteChatSession } from '@/infrastructure/appwrite-chat-session';

import type { AuthUseCases } from '../application/auth-use-cases';
import { AuthError, type AppUser } from '../domain/auth';

export function withAppwriteChatSession(auth: AuthUseCases): AuthUseCases {
  let pairing: Promise<AppUser | null> | undefined;

  function pair<Result>(work: () => Promise<{ user: AppUser | null; result: Result }>) {
    if (pairing) return Promise.reject(new AuthError('unavailable'));
    const operation = Promise.resolve().then(work);
    const identity = operation.then(({ user }) => user);
    pairing = identity;
    const clear = () => { if (pairing === identity) pairing = undefined; };
    void identity.then(clear, clear);
    return operation.then(({ result }) => result);
  }

  async function rollback() {
    await Promise.allSettled([auth.signOut(), appwriteChatSession.signOut()]);
  }

  return {
    ...auth,
    signIn: (credentials) => pair(async () => {
      const pendingAccount = await appwriteChatSession.authenticate(credentials);
      try {
        const user = await auth.signIn(credentials);
        await appwriteChatSession.bind(user, pendingAccount);
        return { user, result: user };
      } catch (error) {
        await rollback();
        throw error;
      }
    }),
    registerClient: (registration) => pair(async () => {
      const pendingAccount = await appwriteChatSession.authenticate(registration);
      const { account } = pendingAccount;
      if (!account.status || !account.labels.includes('client') || account.labels.includes('seller')) {
        await appwriteChatSession.signOut();
        throw new AuthError('profile-unavailable');
      }
      try {
        const result = await auth.registerClient(registration);
        if (result === 'confirmation-required') {
          await appwriteChatSession.signOut();
          return { user: null, result };
        }
        const user = await auth.restoreSession();
        if (!user) throw new AuthError('profile-unavailable');
        await appwriteChatSession.bind(user, pendingAccount);
        return { user, result };
      } catch (error) {
        await rollback();
        throw error;
      }
    }),
    async restoreSession() {
      // Supabase can emit SIGNED_IN before the explicit two-account login returns.
      if (pairing) return pairing;
      const user = await auth.restoreSession();
      if (user && await appwriteChatSession.restore(user)) return user;
      if (user) await auth.signOut();
      await appwriteChatSession.signOut();
      return null;
    },
    observeIdentity: (listener) => auth.observeIdentity((userId) => {
      listener(userId);
      if (!userId) {
        // Neither backend is called from inside Supabase's auth callback.
        setTimeout(() => { if (!pairing) void appwriteChatSession.signOut(); }, 0);
      }
    }),
    async signOut() {
      await auth.signOut();
      await appwriteChatSession.signOut();
    },
  };
}
