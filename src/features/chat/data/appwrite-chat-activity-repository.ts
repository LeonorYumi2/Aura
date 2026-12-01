import { Channel, ID, Permission, Role, type Models } from 'react-native-appwrite';

import { appwriteChatSession } from '@/infrastructure/appwrite-chat-session';

import type { ChatActivityRepository, ConversationUnread, TypingEvent } from '../domain/chat-activity';
import { ChatError, type RealtimeConnection, type Unsubscribe } from '../domain/chat';
import { CONVERSATIONS, ensureChatRequest, MESSAGES, READS, runChatFunction } from './appwrite-chat-gateway';
import { counterpart, mapActorId, readConversationRow, type ConversationRow } from './appwrite-chat-mappers';

const READS_ENABLED = process.env.EXPO_PUBLIC_APPWRITE_CHAT_READS === 'true';
const PRESENCE_TTL_MS = 10_000;
const unavailable = () => new ChatError(
  'unavailable', 'Los recibos de lectura de Appwrite aún no están habilitados.',
);

export class AppwriteChatActivityRepository implements ChatActivityRepository {
  async listUnread(signal?: AbortSignal): Promise<ConversationUnread[]> {
    if (!READS_ENABLED) throw unavailable();
    const context = appwriteChatSession.require();
    ensureChatRequest(context, signal);
    const { counts } = await runChatFunction<{ counts: ConversationUnread[] }>(
      context, { operation: 'listUnreadCounts' },
    );
    ensureChatRequest(context, signal);
    if (!Array.isArray(counts) || counts.some(({ conversationId, count }) =>
      typeof conversationId !== 'string' || !Number.isSafeInteger(count) || count < 0)) {
      throw new ChatError('read-failed', 'Appwrite devolvió recibos de lectura inválidos.');
    }
    return counts;
  }

  async markRead(userId: string, messageIds: readonly string[]) {
    if (!READS_ENABLED) throw unavailable();
    const context = appwriteChatSession.require(userId);
    for (let i = 0; i < messageIds.length; i += 100) {
      const batch = messageIds.slice(i, i + 100);
      const { marked } = await runChatFunction<{ marked: number }>(context, {
        operation: 'markMessagesRead', messageIds: batch,
      });
      if (!Number.isSafeInteger(marked) || marked < 0 || marked > batch.length) {
        throw new ChatError('read-failed', 'Appwrite no confirmó los recibos de lectura.');
      }
    }
  }

  observeUnread(
    userId: string,
    onChange: () => void,
    onConnection: (connection: RealtimeConnection) => void,
  ): Unsubscribe {
    if (!READS_ENABLED) return () => undefined;
    const context = appwriteChatSession.require(userId);
    const database = Channel.tablesdb(context.databaseId);
    return context.realtime.subscribe<{ $tableId: string; sender_id?: string; user_id?: string }>(
      [database.table(MESSAGES).row().create().toString(), database.table(READS).row().create().toString()],
      ({ payload }) => {
        if ((payload.$tableId === MESSAGES && payload.sender_id !== context.identity.appwriteId) ||
          (payload.$tableId === READS && payload.user_id === context.identity.appwriteId)) onChange();
      },
      onConnection,
    );
  }

  openTyping(
    conversationId: string,
    userId: string,
    onTyping: (event: TypingEvent) => void,
    onConnection: (connection: RealtimeConnection) => void,
  ) {
    const context = appwriteChatSession.require(userId);
    const presenceId = ID.unique();
    let active = true;
    let peer: string | null = null;
    let unsubscribe: Unsubscribe | undefined;
    let desired: boolean | undefined;
    let announced = false;
    let publishing = false;

    async function publishPending() {
      if (publishing || !peer) return;
      publishing = true;
      while (desired !== undefined && appwriteChatSession.isCurrent(context)) {
        const isTyping = desired;
        desired = undefined;
        if (!isTyping && !announced) continue;

        try {
          if (isTyping) {
            // The recipient is derived from the authorized conversation, never a route param.
            announced = true;
            await context.presences.upsert({
              presenceId,
              status: 'typing',
              expiresAt: new Date(Date.now() + PRESENCE_TTL_MS).toISOString(),
              metadata: { conversationId },
              permissions: [
                Permission.read(Role.user(peer)),
                Permission.read(Role.user(context.identity.appwriteId)),
                Permission.update(Role.user(context.identity.appwriteId)),
                Permission.delete(Role.user(context.identity.appwriteId)),
              ],
            });
          } else {
            await context.presences.delete({ presenceId });
            announced = false;
          }
        } catch {
          // The receiver's inactivity timer and server expiry clear stale presence.
        }
      }
      publishing = false;
    }

    void context.tables.getRow<ConversationRow>({
      databaseId: context.databaseId, tableId: CONVERSATIONS, rowId: conversationId,
    }).then((row) => {
      if (!active || !appwriteChatSession.isCurrent(context)) return;
      peer = counterpart(readConversationRow(row), context.identity);
      if (!peer) {
        onConnection('disconnected');
        return;
      }
      unsubscribe = context.realtime.subscribe<Models.Presence>(
        [Channel.presences()], ({ payload, events }) => {
          if (payload.userId !== peer || !payload.metadata ||
            !('conversationId' in payload.metadata) || payload.metadata.conversationId !== conversationId) return;
          const isTyping = payload.status === 'typing' &&
            !events.some((event) => event.endsWith('.delete'));
          if (peer) onTyping({ senderId: mapActorId(peer, context.identity), isTyping });
        }, onConnection,
      );
      void publishPending();
    }).catch(() => { if (active) onConnection('disconnected'); });

    return {
      publish(isTyping: boolean) {
        if (!active) return;
        desired = isTyping;
        void publishPending();
      },
      close() {
        active = false;
        unsubscribe?.();
        desired = false;
        void publishPending();
      },
    };
  }
}
