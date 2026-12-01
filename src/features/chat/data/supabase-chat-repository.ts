import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/infrastructure/supabase';

import type { ChatActivityRepository, ConversationUnread, TypingEvent } from '../domain/chat-activity';

import {
  ChatError,
  type ChatRepository,
  type Message,
  type RealtimeConnection,
  type Unsubscribe,
} from '../domain/chat';
import { mapConversation, mapMessage, type ConversationRow, type MessageRow } from './chat-mappers';

const MESSAGE_COLUMNS = 'id,conversation_id,sender_id,content,created_at';
const PAGE_SIZE = 200;
let nextChannelId = 0;

const uncertainSend = () => new ChatError(
  'send-uncertain',
  'No pudimos confirmar el envío. Actualiza el historial antes de volver a enviarlo.',
);

export class SupabaseChatRepository implements ChatRepository, ChatActivityRepository {
  private readonly closingTypingChannels = new Map<string, Promise<void>>();

  constructor(private readonly getClient = getSupabaseClient) {}

  async openForProduct(productId: string, clientId: string) {
    const client = this.getClient();
    await this.requireActor(client, clientId);

    const { data: id, error } = await client.schema('public')
      .rpc('get_or_create_conversation', { p_product_id: productId })
      .retry(false)
      .overrideTypes<string, { merge: false }>();
    if (error || typeof id !== 'string' || !id) throw new ChatError('open-failed', 'No pudimos abrir la conversación.');

    const conversations = await this.listConversations(clientId);
    const conversation = conversations.find((item) => item.id === id);
    if (!conversation) throw new ChatError('open-failed', 'No pudimos cargar la conversación.');
    return conversation;
  }

  async listConversations(userId: string, signal?: AbortSignal) {
    const query = this.getClient().schema('public').rpc('list_my_conversations');
    if (signal) query.abortSignal(signal);

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      throw new ChatError('read-failed', 'No pudimos cargar tus conversaciones.');
    }

    const rows: ConversationRow[] = data;
    return rows
      .filter((row) => row.client_id === userId || row.seller_id === userId)
      .map(mapConversation);
  }

  async listMessages(conversationId: string, signal?: AbortSignal) {
    const client = this.getClient();
    const messages: Message[] = [];

    for (let offset = 0; ; offset += PAGE_SIZE) {
      const query = client.schema('public')
        .from('messages')
        .select(MESSAGE_COLUMNS)
        .eq('conversation_id', conversationId)
        .order('created_at')
        .order('id')
        .range(offset, offset + PAGE_SIZE - 1);
      if (signal) query.abortSignal(signal);

      const { data, error } = await query.overrideTypes<MessageRow[], { merge: false }>();
      if (error) throw new ChatError('read-failed', 'No pudimos cargar el historial.');

      messages.push(...data.map(mapMessage));
      if (data.length < PAGE_SIZE) return messages;
    }
  }

  async send(conversationId: string, senderId: string, body: string) {
    const client = this.getClient();
    const actorId = await this.requireActor(client, senderId);
    // Never replay a write if the server may already have committed it.
    const { data, error, status } = await client.schema('public')
      .from('messages')
      .insert({ conversation_id: conversationId, sender_id: actorId, content: body })
      .select(MESSAGE_COLUMNS)
      .single()
      .retry(false)
      .overrideTypes<MessageRow, { merge: false }>()
      .then((result) => result, () => { throw uncertainSend(); });

    if (error) {
      if (status === 0 || status === 408 || status >= 500 || error.code === 'PGRST116') throw uncertainSend();
      throw new ChatError('send-rejected', 'No se pudo enviar el mensaje.');
    }
    if (!data) throw uncertainSend();
    return mapMessage(data);
  }

  subscribe(
    conversationId: string,
    onMessage: (message: Message) => void,
    onConnection?: (connection: RealtimeConnection) => void,
  ): Unsubscribe {
    return this.listen('messages', onConnection, (channel, isActive) => {
      channel.on<MessageRow>('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, ({ new: row }) => {
        if (isActive() && row.conversation_id === conversationId) onMessage(mapMessage(row));
      });
    });
  }

  subscribeToConversations(
    userId: string,
    onChange: () => void,
    onConnection?: (connection: RealtimeConnection) => void,
  ): Unsubscribe {
    return this.listen('conversations', onConnection, (channel, isActive) => {
      const notify = () => {
        if (isActive()) onChange();
      };

      for (const field of ['client_id', 'seller_id']) {
        const binding = { schema: 'public', table: 'conversations', filter: `${field}=eq.${userId}` };
        channel
          .on('postgres_changes', { ...binding, event: 'INSERT' }, notify)
          .on('postgres_changes', { ...binding, event: 'UPDATE' }, notify);
      }
    });
  }

  async listUnread(signal?: AbortSignal): Promise<ConversationUnread[]> {
    const query = this.getClient().schema('public').rpc('list_my_chat_unread_counts');
    if (signal) query.abortSignal(signal);

    const { data, error } = await query;
    if (error || !Array.isArray(data)) {
      throw new ChatError('read-failed', 'No pudimos cargar los mensajes sin leer.');
    }
    const rows: { conversation_id: string; unread_count: number | string }[] = data;
    return rows.map(({ conversation_id, unread_count }) => ({
      conversationId: conversation_id,
      count: Number(unread_count),
    }));
  }

  async markRead(userId: string, messageIds: readonly string[]) {
    const { error } = await this.getClient().schema('public').from('chat_message_reads')
      .upsert(messageIds.map((id) => ({ user_id: userId, message_id: id })), {
        onConflict: 'user_id,message_id',
        ignoreDuplicates: true,
      });
    if (error) throw new ChatError('read-failed', 'No pudimos registrar la lectura.');
  }

  observeUnread(
    userId: string,
    onChange: () => void,
    onConnection: (connection: RealtimeConnection) => void,
  ): Unsubscribe {
    return this.listen('unread', onConnection, (channel, isActive) => {
      const refresh = () => { if (isActive()) onChange(); };
      channel
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'messages', filter: `sender_id=neq.${userId}`,
        }, refresh)
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'chat_message_reads', filter: `user_id=eq.${userId}`,
        }, refresh);
    });
  }

  openTyping(
    conversationId: string,
    userId: string,
    onTyping: (event: TypingEvent) => void,
    onConnection: (connection: RealtimeConnection) => void,
  ) {
    const client = this.getClient();
    const topic = `aura-chat-typing:${conversationId}`;
    let channel: RealtimeChannel | undefined;
    let active = true;
    let connected = false;
    let typing = false;

    function send() {
      if (!connected || !channel) return;
      void channel.send({
        type: 'broadcast',
        event: 'typing',
        payload: { senderId: userId, isTyping: typing } satisfies TypingEvent,
      }).catch(() => undefined);
    }

    const connect = () => {
      if (!active) return;
      channel = client.channel(topic, { config: { private: true, broadcast: { self: false } } });
      channel.on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (active && typeof payload?.senderId === 'string' && typeof payload?.isTyping === 'boolean') {
          onTyping({ senderId: payload.senderId, isTyping: payload.isTyping });
        }
      }).subscribe((status) => {
        if (!active) return;
        connected = status === 'SUBSCRIBED';
        onConnection(connected ? 'connected' : 'disconnected');
        if (connected && typing) send();
      });
    };

    const closing = this.closingTypingChannels.get(topic);
    if (closing) {
      void closing.then(connect).catch(() => { if (active) onConnection('disconnected'); });
    } else {
      connect();
    }

    return {
      publish(isTyping: boolean) {
        if (!active) return;
        typing = isTyping;
        send();
      },
      close: () => {
        if (!active) return;
        active = false;
        if (!channel) return;
        const leaving = channel;
        // Supabase reuses a channel with the same topic. Wait for leave before rejoining.
        const done = client.removeChannel(leaving).then(
          (status) => { if (status !== 'ok') leaving.teardown(); },
          () => leaving.teardown(),
        );
        this.closingTypingChannels.set(topic, done);
        void done.then(() => {
          if (this.closingTypingChannels.get(topic) === done) this.closingTypingChannels.delete(topic);
        });
      },
    };
  }

  private async requireActor(client: SupabaseClient, expectedId: string) {
    const { data, error } = await client.auth.getUser();
    if (error || data.user?.id !== expectedId) {
      throw new ChatError('unavailable', 'No pudimos verificar tu sesión. Vuelve a intentarlo.');
    }
    return data.user.id;
  }

  private listen(
    name: string,
    onConnection: ((connection: RealtimeConnection) => void) | undefined,
    bind: (channel: RealtimeChannel, isActive: () => boolean) => void,
  ): Unsubscribe {
    const client = this.getClient();
    const channel = client.channel(`aura-chat:${name}:${++nextChannelId}`, {
      config: { postgres_changes_options: { wait: true } },
    });
    let active = true;

    const unsubscribe = () => {
      if (!active) return;
      active = false;
      void client.removeChannel(channel).then(
        (status) => { if (status !== 'ok') channel.teardown(); },
        () => channel.teardown(),
      );
    };

    try {
      bind(channel, () => active);
      channel.subscribe((status) => {
        if (active) onConnection?.(status === 'SUBSCRIBED' ? 'connected' : 'disconnected');
      });
      return unsubscribe;
    } catch (error) {
      unsubscribe();
      throw error;
    }
  }
}
