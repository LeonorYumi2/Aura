import { Redirect, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useSession } from '@/features/auth/presentation/session-provider';
import { useProductDetail } from '@/features/products/presentation/use-catalog';

import type { ChatViewerRole, ConversationInboxItem } from './chat-view-types';
import { useChatUnread } from './chat-unread-provider';
import { ConversationInboxView } from './conversation-inbox-view';
import { ConversationThreadView } from './conversation-thread-view';
import { useConversations, useMessages } from './use-chat';
import { useChatForeground, useConversationTyping, useReadVisibleMessages } from './use-conversation-activity';

const RECONNECTING = 'Reconectando el chat. Puedes actualizar para comprobar si hay mensajes nuevos.';

function openConversationRoute(item: ConversationInboxItem) {
  router.push({ pathname: '/chat/[conversationId]', params: { conversationId: item.id } });
}

function ChatsScreen({ role }: { role: ChatViewerRole }) {
  const focused = useIsFocused();
  const inbox = useConversations({ enabled: focused });
  const { byConversation } = useChatUnread();

  return (
    <ConversationInboxView
      role={role}
      conversations={inbox.data.map((item) => ({ ...item, unreadCount: byConversation.get(item.id) }))}
      loading={inbox.status === 'loading' && inbox.data.length === 0}
      error={inbox.data.length === 0 ? inbox.error?.message : null}
      connectionNotice={
        inbox.data.length > 0 && inbox.error ? inbox.error.message :
          inbox.realtimeStatus === 'disconnected' ? RECONNECTING : null
      }
      onRetry={inbox.retry}
      onSelectConversation={openConversationRoute}
      onExploreCatalog={role === 'client' ? () => router.push('/client/explore') : undefined}
    />
  );
}

export function ClientChatsScreen() {
  return <ChatsScreen role="client" />;
}

export function SellerInquiriesScreen() {
  return <ChatsScreen role="seller" />;
}

// The thread lives outside tab layouts.
export function ConversationDetailScreen() {
  const { state } = useSession();
  const { conversationId } = useLocalSearchParams<{ conversationId?: string }>();
  const id = typeof conversationId === 'string' ? conversationId.trim() : '';

  if (state.status === 'loading') return null;
  if (state.status !== 'authenticated') return <Redirect href="/login" />;

  return (
    <AuthorizedConversation
      key={JSON.stringify([state.user.id, id])}
      id={id}
      viewerId={state.user.id}
      viewerRole={state.user.role}
    />
  );
}

function AuthorizedConversation({ id, viewerId, viewerRole }: {
  id: string;
  viewerId: string;
  viewerRole: ChatViewerRole;
}) {
  const focused = useIsFocused();
  const inbox = useConversations({ enabled: focused && Boolean(id) });
  const conversation = inbox.data.find((item) => item.id === id &&
    (item.clientId === viewerId || item.sellerId === viewerId));
  const thread = useMessages(conversation?.id, { enabled: focused });
  const foreground = useChatForeground();
  const active = focused && foreground && Boolean(conversation);
  const counterpartId = conversation
    ? conversation.clientId === viewerId ? conversation.sellerId : conversation.clientId
    : undefined;
  const typing = useConversationTyping(conversation?.id, viewerId, counterpartId, active);
  const onVisibleIncoming = useReadVisibleMessages(active, thread.realtimeStatus);
  const detail = useProductDetail(conversation?.productId);
  const [draft, setDraft] = useState('');
  const fragrance = detail.data;

  const checkingAccess = Boolean(id && !conversation &&
    (inbox.status === 'loading' || inbox.status === 'idle'));
  const error = conversation
    ? thread.data.length === 0 ? thread.error?.message : null
    : checkingAccess ? null : inbox.error?.message ?? 'Esta conversación no está disponible.';
  const connectionNotice = conversation
    ? thread.data.length > 0 && thread.error ? thread.error.message :
      thread.realtimeStatus === 'disconnected' ? RECONNECTING : null
    : null;
  const product = conversation ? {
    id: conversation.productId,
    name: conversation.productName || fragrance?.name || 'Fragancia',
    brand: conversation.productBrand || fragrance?.brand,
    imageKey: conversation.productImageKey ?? fragrance?.imageKey,
    family: fragrance?.family,
    price: fragrance?.price,
    volumeMl: fragrance?.volumeMl,
    concentration: fragrance?.concentration,
  } : null;
  const uncertain = thread.sendError?.code === 'send-uncertain';
  const productId = product?.id;

  return (
    <ConversationThreadView
      viewerRole={viewerRole}
      currentUserId={thread.userId}
      counterpartName={conversation?.counterpartName ?? ''}
      product={product}
      messages={conversation ? thread.data : []}
      loading={checkingAccess || (thread.status === 'loading' && thread.data.length === 0)}
      error={error}
      connectionNotice={connectionNotice}
      onRetry={conversation ? thread.retry : inbox.error ? inbox.retry : undefined}
      draft={conversation ? draft : ''}
      onChangeDraft={(value) => {
        setDraft(value);
        typing.setTyping(Boolean(value.trim()));
      }}
      onVisibleIncoming={onVisibleIncoming}
      counterpartTyping={typing.isTyping}
      sending={thread.isSending}
      sendError={thread.sendError?.message}
      onRefreshAfterSendError={uncertain ? thread.retry : undefined}
      onSendMessage={conversation && focused ? (body) => {
        typing.setTyping(false);
        return thread.send(body);
      } : undefined}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else router.replace(viewerRole === 'seller' ? '/seller/inquiries' : '/client/chats');
      }}
      onPressProduct={productId
        ? () => router.push({ pathname: '/fragrance/[id]', params: { id: productId } })
        : undefined}
    />
  );
}
