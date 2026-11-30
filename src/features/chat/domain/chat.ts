/** Pure domain model. Must not import React Native, Expo or any SDK. */

export type Conversation = {
  id: string;
  productId: string;
  clientId: string;
  sellerId: string;
  lastMessageAt: string | null;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
};

export type Unsubscribe = () => void;

/**
 * Contract implemented in `data/`. Realtime transport (Supabase Realtime now,
 * Appwrite Realtime later) must stay behind `subscribe`.
 */
export interface ChatRepository {
  openForProduct(productId: string, clientId: string): Promise<Conversation>;
  listConversations(userId: string): Promise<Conversation[]>;
  listMessages(conversationId: string): Promise<Message[]>;
  send(conversationId: string, senderId: string, body: string): Promise<Message>;
  subscribe(conversationId: string, onMessage: (message: Message) => void): Unsubscribe;
}
