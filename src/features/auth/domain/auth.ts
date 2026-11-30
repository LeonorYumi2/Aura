/** Models and operations shared by every authentication provider. */
export type UserRole = 'client' | 'seller';

export type AppUser = {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
};

export type Credentials = {
  email: string;
  password: string;
};

export type ClientRegistration = Credentials & { fullName: string };
export type RegistrationResult = 'signed-in' | 'confirmation-required';

export type AuthErrorCode =
  | 'configuration'
  | 'invalid-credentials'
  | 'email-unconfirmed'
  | 'email-in-use'
  | 'invalid-email'
  | 'weak-password'
  | 'rate-limit'
  | 'profile-unavailable'
  | 'unavailable';

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
    this.name = 'AuthError';
  }
}

export interface AuthRepository {
  signIn(credentials: Credentials): Promise<AppUser>;
  registerClient(registration: ClientRegistration): Promise<RegistrationResult>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<AppUser | null>;
  /** Emits the restored identity first, followed by changes in authentication. */
  observeIdentity(listener: (userId: string | null) => void): () => void;
}
