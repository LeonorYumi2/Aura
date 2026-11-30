import type { AuthRepository, ClientRegistration, Credentials } from '../domain/auth';

export function createAuthUseCases(repository: AuthRepository) {
  return {
    signIn: ({ email, password }: Credentials) =>
      repository.signIn({ email: email.trim(), password }),
    registerClient: ({ fullName, email, password }: ClientRegistration) =>
      repository.registerClient({ fullName: fullName.trim(), email: email.trim(), password }),
    restoreSession: () => repository.getCurrentUser(),
    observeIdentity: (listener: (userId: string | null) => void) =>
      repository.observeIdentity(listener),
    signOut: () => repository.signOut(),
  };
}

export type AuthUseCases = ReturnType<typeof createAuthUseCases>;
