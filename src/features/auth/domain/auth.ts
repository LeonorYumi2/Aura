/** Pure domain model. Must not import React Native, Expo or any SDK. */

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

/** Contract implemented in `data/` (Supabase first, Appwrite later). */
export interface AuthRepository {
  signIn(credentials: Credentials): Promise<AppUser>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<AppUser | null>;
}
