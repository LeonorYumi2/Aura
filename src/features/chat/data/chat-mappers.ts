import type { Conversation, Message } from '../domain/chat';

export type ConversationRow = {
  id: string;
  product_id: string;
  product_name: string;
  product_brand: string;
  product_image_key: string | null;
  client_id: string;
  seller_id: string;
  counterpart_name: string;
  last_message: string | null;
  last_message_at: string | null;
  updated_at: string;
};

export type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
};

export function mapConversation(row: ConversationRow): Conversation {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    productBrand: row.product_brand,
    productImageKey: row.product_image_key,
    clientId: row.client_id,
    sellerId: row.seller_id,
    counterpartName: row.counterpart_name,
    lastMessage: row.last_message,
    lastMessageAt: row.last_message_at,
    updatedAt: row.updated_at,
  };
}

export function mapMessage(row: MessageRow): Message {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    body: row.content,
    sentAt: row.created_at,
  };
}
