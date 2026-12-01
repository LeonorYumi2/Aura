/** Messaging contracts independent of the persistence and Realtime providers. */

export type Conversation = {
  id: string;
  productId: string;
  productName: string;
  productBrand: string;
  productImageKey: string | null;
  clientId: string;
  sellerId: string;
  counterpartName: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  updatedAt: string;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
};

export type Unsubscribe = () => void;
export type RealtimeConnection = 'connected' | 'disconnected';

export type ChatErrorCode =
  | 'unavailable'
  | 'busy'
  | 'invalid-context'
  | 'invalid-message'
  | 'read-failed'
  | 'open-failed'
  | 'send-rejected'
  | 'send-uncertain';

export class ChatError extends Error {
  constructor(readonly code: ChatErrorCode, message: string) {
    super(message);
    this.name = 'ChatError';
  }
}

export interface ChatRepository {
  openForProduct(productId: string, clientId: string): Promise<Conversation>;
  listConversations(userId: string, signal?: AbortSignal): Promise<Conversation[]>;
  listMessages(conversationId: string, signal?: AbortSignal): Promise<Message[]>;
  send(conversationId: string, senderId: string, body: string): Promise<Message>;
  subscribe(
    conversationId: string,
    onMessage: (message: Message) => void,
    onConnection?: (connection: RealtimeConnection) => void,
  ): Unsubscribe;
  subscribeToConversations(
    userId: string,
    onChange: () => void,
    onConnection?: (connection: RealtimeConnection) => void,
  ): Unsubscribe;
}
