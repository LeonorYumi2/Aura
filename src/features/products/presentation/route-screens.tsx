import { Redirect, router, useFocusEffect, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef } from 'react';

import { useSession } from '@/features/auth/presentation/session-provider';
import { formatInboxTimestamp } from '@/features/chat/presentation/chat-view-types';
import { useConversations, useOpenConversation } from '@/features/chat/presentation/use-chat';
import type { Fragrance } from '@/features/products/domain/fragrance';

import { CatalogView } from './catalog-view';
import { ClientDashboardView } from './client-dashboard-view';
import { FragranceDetailView } from './fragrance-detail-view';
import { useCatalog, useFeaturedProducts, useProductDetail } from './use-catalog';
import {
  type CatalogGenderFilter,
  type FragranceCatalogItem,
  type FragranceDetailItem,
  OLFACTORY_FAMILY_ORDER,
  type OlfactoryFamilyKey,
} from './product-view-types';
import { SellerDashboardView } from './seller-dashboard-view';

function toCatalogItem(fragrance: Fragrance): FragranceCatalogItem {
  return {
    id: fragrance.id,
    name: fragrance.name,
    brand: fragrance.brand,
    price: fragrance.price,
    gender: fragrance.gender,
    family: fragrance.family,
    imageKey: fragrance.imageKey,
    volumeMl: fragrance.volumeMl,
    concentration: fragrance.concentration,
    featured: fragrance.isFeatured,
    isFeatured: fragrance.isFeatured,
  };
}

function toCatalogItems(fragrances: readonly Fragrance[] | null): FragranceCatalogItem[] {
  return fragrances?.map(toCatalogItem) ?? [];
}

function toDetailItem(fragrance: Fragrance): FragranceDetailItem {
  return {
    ...toCatalogItem(fragrance),
    description: fragrance.description,
    topNotes: fragrance.topNotes,
    heartNotes: fragrance.heartNotes,
    baseNotes: fragrance.baseNotes,
    intensity: fragrance.intensity,
    occasion: fragrance.occasion,
    volumeMl: fragrance.volumeMl,
    concentration: fragrance.concentration,
  };
}

function parseGenderParam(raw?: string): CatalogGenderFilter {
  if (!raw) return 'all';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'female' || normalized === 'women' || normalized === 'mujer') return 'female';
  if (normalized === 'male' || normalized === 'men' || normalized === 'hombre') return 'male';
  return 'all';
}

function parseFamilyParam(raw?: string): OlfactoryFamilyKey | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase() as OlfactoryFamilyKey;
  return OLFACTORY_FAMILY_ORDER.includes(normalized) ? normalized : null;
}

function openFragranceDetail(productId: string) {
  router.push({ pathname: '/fragrance/[id]', params: { id: productId } });
}

/**
 * Route-level container for `/client/home`.
 * Reads the authenticated client name and featured products from the catalog hook.
 */
export function ClientHomeScreen() {
  const { state } = useSession();
  const userName = state.status === 'authenticated' ? state.user.displayName : '';
  const featuredQuery = useFeaturedProducts();

  return (
    <ClientDashboardView
      userName={userName}
      featuredProducts={toCatalogItems(featuredQuery.data)}
      loading={featuredQuery.status === 'loading'}
      error={featuredQuery.status === 'error' ? featuredQuery.error : null}
      onRetry={featuredQuery.retry}
      onOpenProfile={() => router.push('/client/profile')}
      onExploreCatalog={(preset) =>
        router.push({
          pathname: '/client/explore',
          params: {
            ...(preset?.gender && preset.gender !== 'all' ? { gender: preset.gender } : {}),
            ...(preset?.family ? { family: preset.family } : {}),
          },
        })
      }
      onSelectProduct={(product) => openFragranceDetail(product.id)}
      onOpenConversations={() => router.push('/client/chats')}
    />
  );
}

/**
 * Route-level container for `/client/explore`.
 * Applies URL filter presets (`gender`, `family`, `q`) to the catalog view.
 */
export function ClientExploreScreen() {
  const catalogQuery = useCatalog();
  const params = useLocalSearchParams<{
    gender?: string;
    family?: string;
    q?: string;
  }>();

  const initialGender = parseGenderParam(params.gender);
  const initialFamily = parseFamilyParam(params.family);
  const initialQuery = params.q ?? '';

  return (
    <CatalogView
      key={`${initialGender}:${initialFamily ?? 'all'}:${initialQuery}`}
      products={toCatalogItems(catalogQuery.data)}
      loading={catalogQuery.status === 'loading'}
      error={catalogQuery.status === 'error' ? catalogQuery.error : null}
      onRetry={catalogQuery.retry}
      initialGender={initialGender}
      initialFamily={initialFamily}
      initialQuery={initialQuery}
      emptyCatalogMessage="No hay fragancias activas que coincidan con el catálogo disponible."
      onSelectProduct={(product) => openFragranceDetail(product.id)}
    />
  );
}

/**
 * Route-level container for `/seller/dashboard`.
 * Uses RLS-visible catalog products without exposing or inferring seller records client-side.
 */
export function SellerDashboardScreen() {
  const { state } = useSession();
  const sellerName = state.status === 'authenticated' ? state.user.displayName : '';
  const productsQuery = useCatalog();
  const focused = useIsFocused();
  const inbox = useConversations({ enabled: focused && state.status === 'authenticated' && state.user.role === 'seller' });
  const recentConversations = inbox.data.slice(0, 4).map((conversation) => ({
    id: conversation.id,
    clientName: conversation.counterpartName,
    productName: conversation.productName,
    productImageKey: conversation.productImageKey,
    lastMessagePreview: conversation.lastMessage,
    updatedAtLabel: formatInboxTimestamp(conversation.lastMessageAt ?? conversation.updatedAt),
  }));

  return (
    <SellerDashboardView
      sellerName={sellerName}
      assignedProducts={toCatalogItems(productsQuery.data)}
      productsLoading={productsQuery.status === 'loading'}
      productsError={productsQuery.status === 'error' ? productsQuery.error : null}
      onRetryProducts={productsQuery.retry}
      recentConversations={recentConversations}
      conversationsLoading={inbox.status === 'loading' && inbox.data.length === 0}
      conversationsError={inbox.error?.message}
      onRetryConversations={inbox.retry}
      onOpenProfile={() => router.push('/seller/profile')}
      onOpenProducts={() => router.push('/seller/products')}
      onOpenInquiries={() => router.push('/seller/inquiries')}
      onSelectProduct={(product) => openFragranceDetail(product.id)}
      onSelectConversation={(conversationId) =>
        router.push({ pathname: '/chat/[conversationId]', params: { conversationId } })
      }
    />
  );
}

/**
 * Route-level container for `/seller/products`.
 * Reuses `CatalogView` for the products authorized by the current RLS context.
 */
export function SellerProductsScreen() {
  const productsQuery = useCatalog();

  return (
    <CatalogView
      eyebrow="Portafolio asignado"
      title="Tus fragancias"
      subtitle="Consulta las fichas olfativas y notas de los productos bajo tu asesoría."
      emptyCatalogMessage="No hay fragancias activas disponibles para tu cuenta."
      products={toCatalogItems(productsQuery.data)}
      loading={productsQuery.status === 'loading'}
      error={productsQuery.status === 'error' ? productsQuery.error : null}
      onRetry={productsQuery.retry}
      onSelectProduct={(product) => openFragranceDetail(product.id)}
    />
  );
}

/**
 * Route-level container for `/fragrance/[id]`.
 * Protected by session check without altering root `_layout.tsx`.
 */
export function FragranceDetailScreen() {
  const { state } = useSession();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const userId = state.status === 'authenticated' ? state.user.id : null;
  const detailQuery = useProductDetail(userId ? id : undefined);
  const { openForProduct, isOpening, openError } = useOpenConversation();
  const activeRequest = useRef<{ opening: boolean } | null>(null);

  useFocusEffect(useCallback(() => {
    if (!userId || !id) return;
    activeRequest.current = { opening: false };
    return () => { activeRequest.current = null; };
  }, [id, userId]));

  async function consultAdvisor(product: FragranceDetailItem) {
    const request = activeRequest.current;
    if (!request || request.opening) return;
    request.opening = true;
    try {
      const conversation = await openForProduct(product.id);
      if (activeRequest.current === request) {
        router.push({
          pathname: '/chat/[conversationId]',
          params: { conversationId: conversation.id },
        });
      }
    } catch {
      // The hook exposes the error for the existing action area.
      request.opening = false;
    }
  }

  if (state.status === 'loading') return null;
  if (state.status !== 'authenticated') return <Redirect href="/login" />;

  const fragrance =
    detailQuery.status === 'success' && detailQuery.data
      ? toDetailItem(detailQuery.data)
      : null;
  const hasProductId = Boolean(id?.trim());

  return (
    <FragranceDetailView
      fragrance={fragrance}
      loading={detailQuery.status === 'loading'}
      error={detailQuery.status === 'error' ? detailQuery.error : null}
      onRetry={hasProductId ? detailQuery.retry : undefined}
      showAdvisorAction={state.user.role === 'client'}
      consultingAdvisor={isOpening}
      advisorError={openError?.message}
      onConsultAdvisor={state.user.role === 'client' ? consultAdvisor : undefined}
      onBack={() => {
        if (router.canGoBack()) router.back();
        else {
          router.replace(
            state.user.role === 'seller' ? '/seller/products' : '/client/explore',
          );
        }
      }}
    />
  );
}
