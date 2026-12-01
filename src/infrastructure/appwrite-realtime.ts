import { AppwriteException, Realtime, type Client } from 'react-native-appwrite';

import type { RealtimeConnection, Unsubscribe } from '@/features/chat/domain/chat';

export class AppwriteRealtime {
  private readonly realtime: Realtime;
  private readonly observers = new Set<(status: RealtimeConnection) => void>();
  private connected = false;
  private closed = false;
  private reconcileTimer: ReturnType<typeof setInterval> | undefined;

  constructor(client: Client) {
    this.realtime = new Realtime(client);
    this.realtime.onOpen(() => this.updateConnection(true));
    this.realtime.onClose(() => this.updateConnection(false));
    this.realtime.onError((_error, statusCode) => {
      if (__DEV__) {
        console.warn(`[Aura] Appwrite Realtime transport error (status=${statusCode ?? 'unknown'}).`);
      }
      this.updateConnection(false);
    });
  }

  subscribe<T>(
    channels: string[],
    listener: (event: { payload: T; events: string[] }) => void,
    onConnection?: (status: RealtimeConnection) => void,
    queries?: string[],
  ): Unsubscribe {
    if (this.closed) return () => undefined;
    let active = true;
    let registered = false;
    let detach: Unsubscribe | undefined;
    const notify = (status: RealtimeConnection) => {
      if (active && registered) onConnection?.(status);
    };

    this.observers.add(notify);
    void this.realtime.subscribe<T>(channels, (event) => {
      if (active && !this.closed) listener(event);
    }, queries).then((subscription) => {
      if (!active || this.closed) {
        void subscription.unsubscribe().catch(() => undefined);
        return;
      }
      detach = () => { void subscription.unsubscribe().catch(() => undefined); };
      registered = true;
      if (this.connected) notify('connected');
      this.scheduleReconciliation();
    }).catch((error: unknown) => {
      if (__DEV__ && channels.some((channel) => channel === 'presences' || channel.startsWith('presences.'))) {
        const code = error instanceof AppwriteException ? error.code : 'unknown';
        console.warn(`[Aura] Appwrite presence subscription failed (code=${code}).`);
      }
      if (active && !this.closed) onConnection?.('disconnected');
    });

    return () => {
      active = false;
      this.observers.delete(notify);
      this.scheduleReconciliation();
      detach?.();
    };
  }

  async close() {
    this.closed = true;
    this.observers.clear();
    this.scheduleReconciliation();
    await this.realtime.disconnect();
  }

  private updateConnection(connected: boolean) {
    if (this.closed) return;
    this.connected = connected;
    for (const observer of this.observers) observer(connected ? 'connected' : 'disconnected');
    this.scheduleReconciliation();
  }

  private scheduleReconciliation() {
    if (this.closed || !this.connected || this.observers.size === 0) {
      clearInterval(this.reconcileTimer);
      this.reconcileTimer = undefined;
      return;
    }
    // SDK onOpen is transport-level. Reconcile snapshots again to cover
    // events committed while authentication and subscriptions were replaying.
    this.reconcileTimer ??= setInterval(() => {
      for (const observer of this.observers) observer('connected');
    }, 30_000);
  }
}
