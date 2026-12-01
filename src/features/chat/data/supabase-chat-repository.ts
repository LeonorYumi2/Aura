import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/infrastructure/supabase';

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

export class SupabaseChatRepository implements ChatRepository {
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
