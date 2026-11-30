import type { AuthError as SupabaseError, User } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { getSupabaseClient } from '@/infrastructure/supabase';

import {
  AuthError,
  type AppUser,
  type AuthErrorCode,
  type AuthRepository,
  type ClientRegistration,
  type Credentials,
  type RegistrationResult,
} from '../domain/auth';

const errorCodes: Record<string, AuthErrorCode> = {
  invalid_credentials: 'invalid-credentials',
  email_not_confirmed: 'email-unconfirmed',
  email_exists: 'email-in-use',
  user_already_exists: 'email-in-use',
  email_address_invalid: 'invalid-email',
  weak_password: 'weak-password',
  over_request_rate_limit: 'rate-limit',
  over_email_send_rate_limit: 'rate-limit',
};

export class SupabaseAuthRepository implements AuthRepository {
  private readonly pendingProfiles = new Map<string, Promise<AppUser>>();

  private get client() {
    try {
      return getSupabaseClient();
    } catch {
      throw new AuthError('configuration');
    }
  }

  async signIn(credentials: Credentials): Promise<AppUser> {
    const { data, error } = await this.client.auth.signInWithPassword(credentials);
    if (error) throw this.translateError(error);
    return this.getProfile(data.user);
  }

  async registerClient(registration: ClientRegistration): Promise<RegistrationResult> {
    const { data, error } = await this.client.auth.signUp({
      email: registration.email,
      password: registration.password,
      options: { data: { full_name: registration.fullName } },
    });
    if (error) throw this.translateError(error);
    if (data.session) return 'signed-in';
    return 'confirmation-required';
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut({ scope: 'local' });
    if (error) throw this.translateError(error);
  }

  async getCurrentUser(): Promise<AppUser | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw this.translateError(error);
    return data.session ? this.getProfile(data.session.user) : null;
  }

  observeIdentity(listener: (userId: string | null) => void): () => void {
    const { auth } = this.client;
    const { data: { subscription } } = auth.onAuthStateChange((_event, session) => {
      listener(session?.user.id ?? null);
    });

    if (Platform.OS === 'web') return () => subscription.unsubscribe();

    const updateRefresh = (state: typeof AppState.currentState) => {
      if (state === 'active') void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    };
    const appStateSubscription = AppState.addEventListener('change', updateRefresh);
    updateRefresh(AppState.currentState);

    return () => {
      subscription.unsubscribe();
      appStateSubscription.remove();
      void auth.stopAutoRefresh();
    };
  }

  private getProfile(user: User): Promise<AppUser> {
    const pending = this.pendingProfiles.get(user.id);
    if (pending) return pending;

    const request = this.fetchProfile(user).finally(() => this.pendingProfiles.delete(user.id));
    this.pendingProfiles.set(user.id, request);
    return request;
  }

  private async fetchProfile(user: User): Promise<AppUser> {
    const { data, error } = await this.client
      .schema('public')
      .from('profiles')
      .select('id, full_name, role')
      .eq('id', user.id)
      .single();

    if (error || (data?.role !== 'client' && data?.role !== 'seller')) {
      throw new AuthError('profile-unavailable');
    }

    return {
      id: user.id,
      email: user.email ?? '',
      displayName: data.full_name ?? '',
      role: data.role,
    };
  }

  private translateError(error: SupabaseError): AuthError {
    if (error.status === 429) return new AuthError('rate-limit');
    return new AuthError((error.code && errorCodes[error.code]) || 'unavailable');
  }
}
