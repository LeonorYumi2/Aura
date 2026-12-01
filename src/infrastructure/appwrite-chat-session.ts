import 'react-native-url-polyfill/auto';

import Storage from 'expo-sqlite/kv-store';
import { NativeModules, Platform } from 'react-native';
import { Account, AppwriteException, Client, Functions, Presences, TablesDB, type Models } from 'react-native-appwrite';

import { AuthError, type AppUser, type Credentials } from '@/features/auth/domain/auth';
import { ChatError } from '@/features/chat/domain/chat';

import { AppwriteRealtime } from './appwrite-realtime';

type ChatIdentity = { supabaseId: string; appwriteId: string };
type NativeCookieStore = { session(endpoint: string, projectId: string): Promise<string | null> };

type Services = {
  client: Client;
  endpoint: string;
  projectId: string;
  account: Account;
  tables: TablesDB;
  functions: Functions;
  presences: Presences;
  realtime: AppwriteRealtime;
  databaseId: string;
  functionId: string;
  storageKey: string;
};

export type AppwriteChatContext = Services & { identity: ChatIdentity };
type PendingAccount = { account: Models.User<Models.Preferences>; services: Services };

function sameAccount(user: AppUser, account: Models.User<Models.Preferences>) {
  const roles = account.labels.filter((label) => label === 'client' || label === 'seller');
  return account.status && roles.length === 1 && roles[0] === user.role &&
    account.email.trim().toLowerCase() === user.email.trim().toLowerCase();
}

function authFailure(error: unknown) {
  if (error instanceof AuthError) return error;
  if (error instanceof AppwriteException) {
    if (error.code === 401) return new AuthError('invalid-credentials');
    if (error.code === 429) return new AuthError('rate-limit');
  }
  return new AuthError('unavailable');
}

class AppwriteChatSession {
  private services: Services | undefined;
  private context: AppwriteChatContext | undefined;
  private closing: Promise<void> | undefined;

  async authenticate(credentials: Credentials) {
    await this.closing;
    const services = this.getServices();
    try {
      // Appwrite maintains the native session cookie. A preexisting cookie
      // cannot stand in for credentials freshly provided in Aura's form.
      await this.deleteCurrentSession(services);
      const session = await services.account.createEmailPasswordSession({
        email: credentials.email.trim(),
        password: credentials.password,
      });
      await this.applyNativeCookie(services);
      const account = await services.account.get();
      if (account.$id !== session.userId) throw new AuthError('invalid-credentials');
      return { account, services };
    } catch (error) {
      await this.signOut();
      throw authFailure(error);
    }
  }

  async bind(user: AppUser, { account, services }: PendingAccount) {
    if (this.services !== services || !sameAccount(user, account)) {
      throw new AuthError('profile-unavailable');
    }

    const identity = { supabaseId: user.id, appwriteId: account.$id };
    // Only the two identifiers are written by Aura. The native SDK owns the cookie.
    await Storage.setItem(services.storageKey, JSON.stringify(identity));
    if (this.services !== services) {
      await Storage.removeItem(services.storageKey);
      throw new AuthError('unavailable');
    }
    this.context = { ...services, identity };
  }

  async restore(user: AppUser): Promise<boolean> {
    await this.closing;
    const services = this.getServices();
    const saved = await Storage.getItem(services.storageKey);
    if (!saved) return false;

    let identity: ChatIdentity;
    try {
      identity = JSON.parse(saved) as ChatIdentity;
    } catch {
      return false;
    }
    if (!identity || identity.supabaseId !== user.id || !identity.appwriteId) return false;

    try {
      await this.applyNativeCookie(services);
      const account = await services.account.get();
      if (this.services !== services || account.$id !== identity.appwriteId || !sameAccount(user, account)) {
        return false;
      }
      this.context = { ...services, identity };
      return true;
    } catch (error) {
      if (error instanceof AppwriteException && error.code === 401) return false;
      throw authFailure(error);
    }
  }

  require(userId?: string): AppwriteChatContext {
    if (!this.context || (userId && userId !== this.context.identity.supabaseId)) {
      throw new ChatError('unavailable', 'Vuelve a iniciar sesión para conectar el chat de Appwrite.');
    }
    return this.context;
  }

  isCurrent(context: AppwriteChatContext) {
    return this.context === context;
  }

  signOut(): Promise<void> {
    if (this.closing) return this.closing;

    const services = this.services;
    this.context = undefined;
    this.services = undefined;
    const cleanup = async () => {
      if (services) {
        await Promise.allSettled([
          Storage.removeItem(services.storageKey),
          services.realtime.close(),
          this.deleteCurrentSession(services),
        ]);
        return;
      }

      // A guest startup can follow a terminated process with a prior pairing.
      // Only reconstruct a client when there is a saved binding to invalidate.
      try {
        const configuration = this.configuration();
        if (!(await Storage.getItem(configuration.storageKey))) return;
        const stale = this.createServices(configuration);
        await Promise.allSettled([
          Storage.removeItem(configuration.storageKey),
          this.deleteCurrentSession(stale),
        ]);
      } catch {
        // A guest remains signed out even if local storage is unavailable.
      }
    };
    const operation = cleanup().finally(() => { this.closing = undefined; });
    this.closing = operation;
    return operation;
  }

  private async applyNativeCookie(services: Services) {
    // Read the SDK's own native cookie jar. Sending the session on the
    // authenticated WebSocket handshake does not depend on implicit cookies.
    const cookies = NativeModules.AppwriteCookies as NativeCookieStore;
    const session = await cookies.session(services.endpoint, services.projectId);
    if (!session) throw new AppwriteException('Missing native session cookie.', 401);
    services.client.setSession(decodeURIComponent(session));
  }

  private async deleteCurrentSession(services: Services) {
    try {
      await services.account.deleteSession({ sessionId: 'current' });
    } catch (error) {
      if (!(error instanceof AppwriteException && (error.code === 401 || error.code === 404))) throw error;
    }
  }

  private configuration() {
    const url = process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT?.trim();
    const projectId = process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID?.trim();
    const databaseId = process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID?.trim() || 'aura-db';
    const functionId = process.env.EXPO_PUBLIC_APPWRITE_FUNCTION_ID?.trim() || 'aura-chat';

    // The registered Appwrite platform in this rollout is Aura's Android app.
    if (Platform.OS !== 'android' || !NativeModules.AppwriteCookies?.session || !url || !projectId) throw new AuthError('configuration');
    let endpoint: URL;
    try {
      endpoint = new URL(url);
    } catch {
      throw new AuthError('configuration');
    }
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash || !/^\/v1\/?$/.test(endpoint.pathname)) {
      throw new AuthError('configuration');
    }

    return {
      endpoint: endpoint.toString().replace(/\/$/, ''),
      projectId,
      databaseId,
      functionId,
      storageKey: `aura.appwrite.chat.${endpoint.host}.${projectId}`,
    };
  }

  private createServices(configuration: ReturnType<AppwriteChatSession['configuration']>): Services {
    const client = new Client()
      .setEndpoint(configuration.endpoint)
      .setProject(configuration.projectId)
      .setPlatform('com.aura.mobile');
    return {
      client,
      endpoint: configuration.endpoint,
      projectId: configuration.projectId,
      account: new Account(client),
      tables: new TablesDB(client),
      functions: new Functions(client),
      presences: new Presences(client),
      realtime: new AppwriteRealtime(client),
      databaseId: configuration.databaseId,
      functionId: configuration.functionId,
      storageKey: configuration.storageKey,
    };
  }

  private getServices() {
    return this.services ??= this.createServices(this.configuration());
  }
}

export const appwriteChatSession = new AppwriteChatSession();
