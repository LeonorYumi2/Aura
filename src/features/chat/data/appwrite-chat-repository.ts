import { AppwriteException, Channel, Query } from 'react-native-appwrite';

import { appwriteChatSession } from '@/infrastructure/appwrite-chat-session';

import { ChatError, type ChatRepository, type Message, type RealtimeConnection } from '../domain/chat';
import { ChatFunctionError, CONVERSATIONS, ensureChatRequest, listChatRows, MESSAGES, runChatFunction } from './appwrite-chat-gateway';
import {
  counterpart,
  mapConversation,
  mapMessage,
  mapMessageRow,
  readConversationRow,
  type ConversationFields,
  type ConversationRow,
  type MessageFields,
  type MessageRow,
} from './appwrite-chat-mappers';

const REJECTED_SEND = new Set([
  'unauthenticated', 'role_not_authorized', 'conversation_not_found',
  'conversation_access_denied', 'invalid_message_content',
]);

export class AppwriteChatRepository implements ChatRepository {
  async openForProduct(productId: string, clientId: string) {
    const context = appwriteChatSession.require(clientId);
    try {
      const { conversation } = await runChatFunction<{ conversation: ConversationFields }>(
        context, { operation: 'createOrGetConversation', productId },
      );
      if (!conversation?.id || conversation.productId !== productId ||
        conversation.clientId !== context.identity.appwriteId) {
        throw new Error('Conversation does not match the active account.');
      }
      return mapConversation(conversation, context.identity);
    } catch {
      throw new ChatError('open-failed', 'No pudimos abrir la conversación en Appwrite.');
    }
  }

  async listConversations(userId: string, signal?: AbortSignal) {
    const context = appwriteChatSession.require(userId);
    try {
      const rows = await listChatRows<ConversationRow>(
        context, CONVERSATIONS, [Query.orderAsc('$id')], signal,
      );
      // Read previews in small groups and let Row Security authorize every read.
      const conversations = rows.map(readConversationRow).filter((row) => counterpart(row, context.identity));
      const items = [];
      for (let i = 0; i < conversations.length; i += 8) {
        ensureChatRequest(context, signal);
        const batch = await Promise.all(conversations.slice(i, i + 8).map(async (conversation) => {
          const { rows: messages } = await context.tables.listRows<MessageRow>({
            databaseId: context.databaseId,
            tableId: MESSAGES,
            queries: [Query.equal('conversation_id', conversation.id), Query.orderDesc('$createdAt'),
              Query.orderDesc('$id'), Query.limit(1)],
            total: false,
            ttl: 0,
          });
          return mapConversation(conversation, context.identity, messages[0]);
        }));
        ensureChatRequest(context, signal);
        items.push(...batch);
      }
      return items;
    } catch {
      throw new ChatError('read-failed', 'No pudimos cargar tus conversaciones en Appwrite.');
    }
  }

  async listMessages(conversationId: string, signal?: AbortSignal) {
    const context = appwriteChatSession.require();
    try {
      const rows = await listChatRows<MessageRow>(
        context, MESSAGES,
        [Query.equal('conversation_id', conversationId), Query.orderAsc('$createdAt'), Query.orderAsc('$id')],
        signal,
      );
      return rows.map((row) => mapMessageRow(row, context.identity));
    } catch {
      throw new ChatError('read-failed', 'No pudimos cargar el historial en Appwrite.');
    }
  }

  async send(conversationId: string, senderId: string, body: string) {
    const context = appwriteChatSession.require(senderId);
    try {
      const { message } = await runChatFunction<{ message: MessageFields }>(
        context, { operation: 'sendMessage', conversationId, content: body },
      );
      if (!message?.id || message.conversationId !== conversationId ||
        message.senderId !== context.identity.appwriteId) {
        throw new Error('Invalid message response.');
      }
      return mapMessage(message, context.identity);
    } catch (error) {
      if ((error instanceof ChatFunctionError && error.reason && REJECTED_SEND.has(error.reason)) ||
        (error instanceof AppwriteException && [400, 401, 403, 404, 429].includes(error.code))) {
        throw new ChatError('send-rejected', 'Appwrite rechazó el envío. Revisa tu sesión e inténtalo de nuevo.');
      }
      throw new ChatError(
        'send-uncertain',
        'No pudimos confirmar el envío. Actualiza el historial antes de volver a enviarlo.',
      );
    }
  }

  subscribe(
    conversationId: string,
    onMessage: (message: Message) => void,
    onConnection?: (connection: RealtimeConnection) => void,
  ) {
    const context = appwriteChatSession.require();
    const channel = Channel.tablesdb(context.databaseId).table(MESSAGES).row().create().toString();
    return context.realtime.subscribe<MessageRow>([channel], ({ payload }) => {
      if (payload.$id && payload.conversation_id === conversationId) {
        onMessage(mapMessageRow(payload, context.identity));
      }
    }, onConnection, [Query.equal('conversation_id', conversationId)]);
  }

  subscribeToConversations(
    userId: string,
    onChange: () => void,
    onConnection?: (connection: RealtimeConnection) => void,
  ) {
    const context = appwriteChatSession.require(userId);
    const table = Channel.tablesdb(context.databaseId).table(CONVERSATIONS);
    return context.realtime.subscribe<ConversationRow>(
      [table.row().create().toString(), table.row().update().toString()],
      ({ payload }) => {
        if (payload.client_id === context.identity.appwriteId || payload.seller_id === context.identity.appwriteId) {
          onChange();
        }
      },
      onConnection,
    );
  }
}
