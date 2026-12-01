import { useCallback, useEffect, useRef, useState } from 'react';

import { ChatError, type RealtimeConnection, type Unsubscribe } from '../domain/chat';

export type ChatQueryResult<T> = {
  data: T[];
  status: 'idle' | 'loading' | 'success' | 'empty' | 'error';
  error: ChatError | null;
  realtimeStatus: 'idle' | 'connecting' | RealtimeConnection;
  retry: () => void;
};

export type LiveCollectionSource<T> = {
  key: string;
  load: (signal: AbortSignal) => Promise<T[]>;
  subscribe: (
    onEvent: (item?: T) => void,
    onConnection: (connection: RealtimeConnection) => void,
  ) => Unsubscribe;
  merge: (current: T[], incoming: T[]) => T[];
};

type Snapshot<T> = {
  key: string;
  attempt: number;
  data: T[];
  loaded: boolean;
  error: ChatError | null;
  realtimeStatus: 'connecting' | RealtimeConnection;
};

export function useLiveCollection<T>(source: LiveCollectionSource<T> | null, clearWhenDisabled = false) {
  const [attempt, setAttempt] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot<T> | null>(null);
  const live = useRef<{ key: string; append: (item: T) => void; refresh: () => void } | null>(null);
  const retry = useCallback(() => setAttempt((current) => current + 1), []);
  const append = useCallback((key: string, item: T) => {
    if (live.current?.key === key) live.current.append(item);
  }, []);

  const refresh = useCallback((key: string) => {
    if (live.current?.key === key) live.current.refresh();
  }, []);

  if (clearWhenDisabled && !source && snapshot) setSnapshot(null);

  useEffect(() => {
    if (!source) return;
    const { key, load, merge, subscribe } = source;
    const controller = new AbortController();
    let reading = false;
    let needsRefresh = false;

    function commit(update: (current: Snapshot<T>) => Snapshot<T>) {
      if (controller.signal.aborted) return;
      setSnapshot((current) => {
        if (controller.signal.aborted) return current;
        const previous = current?.key === key ? current : null;
        const base: Snapshot<T> = {
          key,
          attempt,
          data: previous?.data ?? [],
          loaded: previous?.loaded ?? false,
          error: previous?.attempt === attempt ? previous.error : null,
          realtimeStatus: previous?.attempt === attempt ? previous.realtimeStatus : 'connecting',
        };
        return update(base);
      });
    }

    async function read() {
      reading = true;
      while (needsRefresh && !controller.signal.aborted) {
        needsRefresh = false;
        try {
          const incoming = await load(controller.signal);
          commit((current) => ({
            ...current,
            data: merge(current.data, incoming),
            loaded: true,
            error: null,
          }));
        } catch (failure) {
          const error = failure instanceof ChatError
            ? failure
            : new ChatError('read-failed', 'No pudimos actualizar el chat.');
          commit((current) => ({ ...current, error }));
        }
      }
      reading = false;
    }

    function refresh() {
      needsRefresh = true;
      if (!reading) void read();
    }

    function onEvent(item?: T) {
      if (item === undefined) {
        refresh();
        return;
      }
      commit((current) => ({ ...current, data: merge(current.data, [item]) }));
    }

    function onConnection(connection: RealtimeConnection) {
      commit((current) => ({ ...current, realtimeStatus: connection }));
      // Reconcile once the channel is ready, including after any automatic rejoin.
      if (connection === 'connected') refresh();
    }

    live.current = { key, append: onEvent, refresh };
    let unsubscribe: Unsubscribe | undefined;
    try {
      unsubscribe = subscribe(onEvent, onConnection);
    } catch {
      // Still load the initial data when Realtime cannot be initialized.
      void Promise.resolve().then(() => onConnection('disconnected'));
    }
    refresh();

    return () => {
      controller.abort();
      live.current = null;
      unsubscribe?.();
    };
  }, [attempt, source]);

  const current = source && snapshot?.key === source.key ? snapshot : null;
  const fresh = current?.attempt === attempt ? current : null;
  const data = current?.data ?? [];
  const query: ChatQueryResult<T> = {
    data,
    status: !source ? 'idle' : fresh?.error ? 'error' : !fresh?.loaded ? 'loading' :
      data.length > 0 ? 'success' : 'empty',
    error: fresh?.error ?? null,
    realtimeStatus: source ? fresh?.realtimeStatus ?? 'connecting' : 'idle',
    retry,
  };

  return { query, append, refresh };
}
