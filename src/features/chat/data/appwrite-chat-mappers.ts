import type { Models } from 'react-native-appwrite';

import type { AppwriteChatContext } from '@/infrastructure/appwrite-chat-session';

import type { Conversation, Message } from '../domain/chat';

type Identity = AppwriteChatContext['identity'];

export type ConversationFields = {
  id: string;
  productId: string;
  productName: string;
  productBrand: string;
  productImageKey: string | null;
  clientId: string;
  sellerId: string;
  clientName: string;
  sellerName: string;
  updatedAt: string;
};

export type ConversationRow = Models.Row & {
  product_id: string;
  product_name: string;
  product_brand: string;
  product_image_key: string | null;
  client_id: string;
  seller_id: string;
  client_name: string;
  seller_name: string;
  updated_at?: string;
};

export type MessageRow = Models.Row & {
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at?: string;
};

export type MessageFields = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
};

export const mapActorId = (id: string, identity: Identity) =>
  id === identity.appwriteId ? identity.supabaseId : `appwrite:${id}`;

export function counterpart(fields: Pick<ConversationFields, 'clientId' | 'sellerId'>, identity: Identity) {
  if (fields.clientId === identity.appwriteId) return fields.sellerId;
  if (fields.sellerId === identity.appwriteId) return fields.clientId;
  return null;
}

export function readConversationRow(row: ConversationRow): ConversationFields {
  return {
    id: row.$id,
    productId: row.product_id,
    productName: row.product_name,
    productBrand: row.product_brand,
    productImageKey: row.product_image_key,
    clientId: row.client_id,
    sellerId: row.seller_id,
    clientName: row.client_name,
    sellerName: row.seller_name,
    updatedAt: row.updated_at ?? row.$updatedAt,
  };
}

export function mapConversation(
  fields: ConversationFields,
  identity: Identity,
  lastMessage?: MessageRow,
): Conversation {
  return {
    id: fields.id,
    productId: fields.productId,
    productName: fields.productName,
    productBrand: fields.productBrand,
    productImageKey: fields.productImageKey ?? null,
    clientId: mapActorId(fields.clientId, identity),
    sellerId: mapActorId(fields.sellerId, identity),
    counterpartName: fields.clientId === identity.appwriteId ? fields.sellerName : fields.clientName,
    lastMessage: lastMessage?.content ?? null,
    lastMessageAt: lastMessage?.created_at ?? lastMessage?.$createdAt ?? null,
    updatedAt: fields.updatedAt,
  };
}

export function mapMessage(fields: MessageFields, identity: Identity): Message {
  return {
    id: fields.id,
    conversationId: fields.conversationId,
    senderId: mapActorId(fields.senderId, identity),
    body: fields.content,
    sentAt: fields.createdAt,
  };
}

export function mapMessageRow(row: MessageRow, identity: Identity) {
  return mapMessage({
    id: row.$id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    createdAt: row.created_at ?? row.$createdAt,
  }, identity);
}
