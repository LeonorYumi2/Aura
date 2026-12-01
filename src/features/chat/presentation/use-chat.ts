import { useMemo, useRef, useState } from 'react';

import { chatUseCases } from '@/di/chat';
import { useSession } from '@/features/auth/presentation/session-provider';

import { mergeMessages, orderConversations } from '../application/chat-order';
import { ChatError, type Conversation, type Message } from '../domain/chat';
import {
  useLiveCollection,
  type ChatQueryResult,
  type LiveCollectionSource,
} from './use-live-collection';

export type { ChatQueryResult } from './use-live-collection';

export type ChatSubscriptionOptions = { enabled?: boolean };

export type ChatMessagesResult = ChatQueryResult<Message> & {
  userId: string | null;
  send: (body: string) => Promise<Message>;
  isSending: boolean;
  sendError: ChatError | null;
};

export type OpenConversationResult = {
  openForProduct: (productId: string) => Promise<Conversation>;
  isOpening: boolean;
  openError: ChatError | null;
};

function useChatAction<T>(key: string | null, fallback: ChatError) {
  const pending = useRef(new Set<string>());
  const [result, setResult] = useState<{ key: string; busy: boolean; error: ChatError | null } | null>(null);

  async function run(action: () => Promise<T>): Promise<T> {
    if (!key) throw new ChatError('unavailable', 'Esta acción no está disponible en esta sesión.');
    const active = pending.current;
    if (active.has(key)) throw new ChatError('busy', 'Espera a que termine la operación en curso.');

    active.add(key);
    setResult({ key, busy: true, error: null });

    let error: ChatError | null = null;
    try {
      return await action();
    } catch (failure) {
      error = failure instanceof ChatError ? failure : fallback;
      throw error;
    } finally {
      active.delete(key);
      setResult((current) => current?.key === key ? { key, busy: false, error } : current);
    }
  }

  const current = result?.key === key ? result : null;
  return { run, busy: current?.busy ?? false, error: current?.error ?? null };
}

const SEND_ERROR = new ChatError(
  'send-uncertain',
  'No pudimos confirmar el envío. Actualiza el historial antes de volver a enviarlo.',
);
const OPEN_ERROR = new ChatError('open-failed', 'No pudimos abrir la conversación.');

export function useConversations({ enabled = true }: ChatSubscriptionOptions = {}): ChatQueryResult<Conversation> {
  const { state } = useSession();
  const userId = state.status === 'authenticated' ? state.user.id : null;
  const source = useMemo<LiveCollectionSource<Conversation> | null>(() => {
    if (!enabled || !userId) return null;
    return {
      key: userId,
      load: (signal) => chatUseCases.listConversations(userId, signal),
      subscribe: (onEvent, onConnection) =>
        chatUseCases.subscribeToConversations(userId, onEvent, onConnection),
      merge: (_current, incoming) => orderConversations(incoming),
    };
  }, [enabled, userId]);

  return useLiveCollection(source).query;
}

export function useMessages(
  conversationId: string | null | undefined,
  { enabled = true }: ChatSubscriptionOptions = {},
): ChatMessagesResult {
  const { state } = useSession();
  const userId = state.status === 'authenticated' ? state.user.id : null;
  const id = conversationId?.trim() ?? '';
  const source = useMemo<LiveCollectionSource<Message> | null>(() => {
    if (!enabled || !userId || !id) return null;
    return {
      key: JSON.stringify([userId, id]),
      load: (signal) => chatUseCases.listMessages(id, signal),
      subscribe: (onEvent, onConnection) => chatUseCases.subscribeToMessages(id, onEvent, onConnection),
      merge: mergeMessages,
    };
  }, [enabled, id, userId]);

  const { query, append } = useLiveCollection(source);
  const action = useChatAction<Message>(source?.key ?? null, SEND_ERROR);

  function send(body: string) {
    return action.run(async () => {
      if (!source || !userId) throw SEND_ERROR;
      const message = await chatUseCases.sendMessage(id, userId, body);
      append(source.key, message);
      return message;
    });
  }

  return { ...query, userId, send, isSending: action.busy, sendError: action.error };
}

export function useOpenConversation(): OpenConversationResult {
  const { state } = useSession();
  const clientId = state.status === 'authenticated' && state.user.role === 'client' ? state.user.id : null;
  const action = useChatAction<Conversation>(clientId, OPEN_ERROR);

  return {
    openForProduct: (productId) => action.run(() => {
      if (!clientId) throw OPEN_ERROR;
      return chatUseCases.openConversation(productId, clientId);
    }),
    isOpening: action.busy,
    openError: action.error,
  };
}
