import { createContext, use, useCallback, useMemo, type PropsWithChildren } from 'react';

import { chatActivityUseCases } from '@/di/chat';
import { useSession } from '@/features/auth/presentation/session-provider';

import type { ConversationUnread } from '../domain/chat-activity';
import { useLiveCollection, type LiveCollectionSource } from './use-live-collection';

type ChatUnread = {
  total: number;
  byConversation: ReadonlyMap<string, number>;
  markRead: (ids: readonly string[]) => Promise<void>;
};

const ChatUnreadContext = createContext<ChatUnread | null>(null);

export function ChatUnreadProvider({ children }: PropsWithChildren) {
  const { state } = useSession();
  const userId = state.status === 'authenticated' ? state.user.id : null;
  const source = useMemo<LiveCollectionSource<ConversationUnread> | null>(() => userId ? {
    key: userId,
    load: chatActivityUseCases.listUnread,
    subscribe: (onEvent, onConnection) =>
      chatActivityUseCases.observeUnread(userId, onEvent, onConnection),
    merge: (_current, incoming) => incoming,
  } : null, [userId]);
  const { query, refresh } = useLiveCollection(source, true);
  const markRead = useCallback(async (ids: readonly string[]) => {
    if (!userId || ids.length === 0) return;
    await chatActivityUseCases.markRead(userId, ids);
    refresh(userId);
  }, [refresh, userId]);

  const value = useMemo(() => ({
    total: query.data.reduce((total, item) => total + item.count, 0),
    byConversation: new Map(query.data.map(({ conversationId, count }) => [conversationId, count])),
    markRead,
  }), [markRead, query.data]);

  return <ChatUnreadContext.Provider value={value}>{children}</ChatUnreadContext.Provider>;
}

export function useChatUnread(): ChatUnread {
  const value = use(ChatUnreadContext);
  if (!value) throw new Error('ChatUnreadProvider is required.');
  return value;
}
