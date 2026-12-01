import { Redirect, router, useLocalSearchParams } from 'expo-router';

import { useSession } from '@/features/auth/presentation/session-provider';
import type { OlfactoryFamilyKey } from '@/shared/theme';

import {
  type ChatProductContext,
  type ChatThreadMessage,
  type ConversationInboxItem,
} from './chat-view-types';
import { ConversationInboxView } from './conversation-inbox-view';
import { ConversationThreadView } from './conversation-thread-view';

const EMPTY_INBOX: readonly ConversationInboxItem[] = [];
const EMPTY_MESSAGES: readonly ChatThreadMessage[] = [];

function openConversationRoute(item: ConversationInboxItem) {
  router.push({
    pathname: '/chat/[conversationId]',
    params: {
      conversationId: item.id,
      counterpartName: item.counterpartName,
      ...(item.productId ? { productId: item.productId } : {}),
      productName: item.productName,
      ...(item.productBrand ? { productBrand: item.productBrand } : {}),
      ...(item.productImageKey ? { productImageKey: item.productImageKey } : {}),
      ...(item.productFamily ? { productFamily: item.productFamily } : {}),
    },
  });
}

/**
 * Route-level container for `/client/chats`.
 * Ready to receive `useConversations()` data without altering visual props.
 */
export function ClientChatsScreen() {
  return (
    <ConversationInboxView
      role="client"
      conversations={EMPTY_INBOX}
      loading={false}
      error={null}
      onSelectConversation={openConversationRoute}
      onExploreCatalog={() => router.push('/client/explore')}
    />
  );
}

/**
 * Route-level container for `/seller/inquiries`.
 * Ready to receive `useConversations()` data without altering visual props.
 */
export function SellerInquiriesScreen() {
  return (
    <ConversationInboxView
      role="seller"
      conversations={EMPTY_INBOX}
      loading={false}
      error={null}
      onSelectConversation={openConversationRoute}
    />
  );
}

/**
 * Route-level container for `/chat/[conversationId]`.
 * Lives outside tab layouts so `FloatingPillBar` remains hidden.
 */
export function ConversationDetailScreen() {
  const { state } = useSession();
  const params = useLocalSearchParams<{
    conversationId?: string;
    counterpartName?: string;
    productId?: string;
    productName?: string;
    productBrand?: string;
    productImageKey?: string;
    productFamily?: string;
  }>();

  if (state.status === 'loading') return null;
  if (state.status !== 'authenticated') return <Redirect href="/login" />;

  const viewerRole = state.user.role;
  const product: ChatProductContext | null = params.productName
    ? {
        id: params.productId || undefined,
        name: params.productName,
        brand: params.productBrand || null,
        imageKey: params.productImageKey || null,
        family: (params.productFamily as OlfactoryFamilyKey | undefined) ?? null,
      }
    : null;

  return (
    <ConversationThreadView
      key={params.conversationId ?? 'conversation'}
      viewerRole={viewerRole}
      currentUserId={state.user.id}
      counterpartName={params.counterpartName ?? ''}
      product={product}
      messages={EMPTY_MESSAGES}
      loading={false}
      error={null}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else {
          router.replace(viewerRole === 'seller' ? '/seller/inquiries' : '/client/chats');
        }
      }}
      onPressProduct={
        product?.id
          ? () => router.push({ pathname: '/fragrance/[id]', params: { id: product.id! } })
          : undefined
      }
    />
  );
}
