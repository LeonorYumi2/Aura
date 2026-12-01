import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Layers,
  MessagesSquare,
  Package,
  RefreshCw,
} from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  colors,
  familyAccents,
  fontFamily,
  type OlfactoryFamilyKey,
  radii,
  shadows,
  spacing,
  states,
} from '@/shared/theme';
import { AuraText, Button, usePillBarInset } from '@/shared/ui';

import {
  FamilyBadge,
  PerfumeStudioFrame,
  RoleDashboardHeader,
  ShimmerBlock,
  TactileCard,
} from './product-primitives';
import {
  extractFirstName,
  formatFragrancePrice,
  type FragranceCatalogItem,
  OLFACTORY_FAMILY_META,
  OLFACTORY_FAMILY_ORDER,
  type SellerConversationPreview,
} from './product-view-types';

export type SellerDashboardViewProps = {
  sellerName: string;
  assignedProducts: readonly FragranceCatalogItem[];
  productsLoading?: boolean;
  productsError?: string | null;
  onRetryProducts?: () => void;
  recentConversations?: readonly SellerConversationPreview[];
  conversationsLoading?: boolean;
  conversationsError?: string | null;
  onRetryConversations?: () => void;
  onOpenProfile: () => void;
  onOpenProducts: () => void;
  onOpenInquiries: () => void;
  onSelectProduct: (product: FragranceCatalogItem) => void;
  onSelectConversation?: (conversationId: string) => void;
};

export function SellerDashboardView({
  sellerName,
  assignedProducts,
  productsLoading = false,
  productsError = null,
  onRetryProducts,
  recentConversations = [],
  conversationsLoading = false,
  conversationsError = null,
  onRetryConversations,
  onOpenProfile,
  onOpenProducts,
  onOpenInquiries,
  onSelectProduct,
  onSelectConversation,
}: SellerDashboardViewProps) {
  const { width } = useWindowDimensions();
  const tabBarInset = usePillBarInset();
  const reduceMotion = useReducedMotion();

  const horizontalPadding = width >= 640 ? spacing.xl : 18;
  const maxContainerWidth = 720;
  const greetingName = extractFirstName(sellerName);

  // Derived strictly from real `assignedProducts` — zero invented KPIs
  const familyCounts = useMemo(() => {
    const counts: Record<OlfactoryFamilyKey, number> = {
      floral: 0,
      citrus: 0,
      woody: 0,
      amber: 0,
    };
    for (const item of assignedProducts) {
      counts[item.family] = (counts[item.family] ?? 0) + 1;
    }
    return counts;
  }, [assignedProducts]);

  const activeFamiliesCount = useMemo(
    () => OLFACTORY_FAMILY_ORDER.filter((key) => familyCounts[key] > 0).length,
    [familyCounts],
  );

  const previewProducts = assignedProducts.slice(0, 4);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.xs + 2,
          paddingBottom: tabBarInset,
        }}>
        <View style={{ width: '100%', maxWidth: maxContainerWidth, alignSelf: 'center', gap: 18 }}>
          {/* Block 1: Personalized Seller Greeting & Profile Access */}
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(340)}>
            <RoleDashboardHeader
              eyebrow="Panel asesor"
              greetingName={greetingName}
              onOpenProfile={onOpenProfile}
            />
          </Animated.View>

          {/* Block 2: Asymmetric Executive Bento — Assigned Products Counter + Dual Quick Actions */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(50)}>
            <View style={{ gap: 12 }}>
              {/* Main Portfolio Summary Card (Banco Pichincha summary card inspiration) */}
              <View
                style={[
                  {
                    borderRadius: radii.xl,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surfaceInverse,
                    padding: 20,
                    gap: 14,
                    overflow: 'hidden',
                  },
                  shadows.soft,
                ]}>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    right: -36,
                    bottom: -36,
                    width: 164,
                    height: 164,
                    borderRadius: radii.pill,
                    backgroundColor: colors.highlight,
                    opacity: 0.22,
                  }}
                />

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: spacing.md,
                  }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <AuraText
                      variant="overline"
                      style={{ color: colors.highlightSoft, fontSize: 10.5, letterSpacing: 2.1 }}>
                      Catálogo bajo tu cargo
                    </AuraText>

                    {productsLoading ? (
                      <ShimmerBlock
                        height={48}
                        width={96}
                        radius={radii.md}
                        style={{ marginTop: 4, backgroundColor: colors.accent }}
                      />
                    ) : (
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                        <AuraText
                          style={{
                            fontFamily: fontFamily.serifSemiBold,
                            fontSize: 52,
                            lineHeight: 54,
                            letterSpacing: -1.2,
                            color: colors.textOnInverse,
                          }}>
                          {assignedProducts.length}
                        </AuraText>
                        <AuraText
                          style={{
                            fontFamily: fontFamily.sansMedium,
                            fontSize: 16,
                            lineHeight: 22,
                            color: colors.highlightSoft,
                          }}>
                          {assignedProducts.length === 1
                            ? 'fragancia asignada'
                            : 'fragancias asignadas'}
                        </AuraText>
                      </View>
                    )}
                  </View>

                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: radii.pill,
                      backgroundColor: colors.highlightSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Layers size={20} color={colors.primary} strokeWidth={2} />
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderColor: colors.accent,
                  }}>
                  <AuraText
                    variant="caption"
                    style={{ color: colors.textOnInverse, opacity: 0.86 }}>
                    {productsLoading
                      ? 'Sincronizando familias olfativas...'
                      : `${activeFamiliesCount} de ${OLFACTORY_FAMILY_ORDER.length} familias olfativas representadas`}
                  </AuraText>

                  <TactileCard
                    accessibilityRole="button"
                    accessibilityLabel="Ir a mis productos asignados"
                    onPress={onOpenProducts}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      borderRadius: radii.pill,
                      backgroundColor: colors.highlightSoft,
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                    }}>
                    <AuraText variant="label" style={{ fontSize: 13, color: colors.textOnAccent }}>
                      Gestionar vista
                    </AuraText>
                    <ArrowRight size={14} color={colors.textOnAccent} strokeWidth={2.2} />
                  </TactileCard>
                </View>
              </View>

              {/* Quick Access Bento Pair: Productos & Consultas */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TactileCard
                  accessibilityRole="button"
                  accessibilityLabel="Abrir sección de productos"
                  onPress={onOpenProducts}
                  style={[
                    {
                      flex: 1,
                      borderRadius: radii.lg,
                      borderCurve: 'continuous',
                      backgroundColor: colors.surfaceRaised,
                      borderWidth: 1,
                      borderColor: colors.border,
                      padding: 15,
                      gap: 10,
                    },
                    shadows.soft,
                  ]}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radii.pill,
                      backgroundColor: colors.surface,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Package size={18} color={colors.primary} strokeWidth={2} />
                  </View>
                  <View style={{ gap: 2 }}>
                    <AuraText variant="bodyStrong">Productos</AuraText>
                    <AuraText variant="caption" tone="secondary">
                      Fichas y notas de tu selección
                    </AuraText>
                  </View>
                </TactileCard>

                <TactileCard
                  accessibilityRole="button"
                  accessibilityLabel="Abrir bandeja de consultas de clientes"
                  onPress={onOpenInquiries}
                  style={{
                    flex: 1,
                    borderRadius: radii.lg,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    padding: 15,
                    gap: 10,
                    overflow: 'hidden',
                  }}>
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      bottom: 0,
                      left: 0,
                      backgroundColor: colors.highlightSoft,
                      opacity: 0.44,
                    }}
                  />
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radii.pill,
                      backgroundColor: colors.primary,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <MessagesSquare size={18} color={colors.textOnInverse} strokeWidth={2} />
                  </View>
                  <View style={{ gap: 2 }}>
                    <AuraText variant="bodyStrong">Consultas</AuraText>
                    <AuraText variant="caption" tone="primary">
                      Responder asesorías activas
                    </AuraText>
                  </View>
                </TactileCard>
              </View>
            </View>
          </Animated.View>

          {/* Block 3: Available Olfactory Families Summary */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(110)}>
            <View
              style={{
                borderRadius: radii.xl,
                borderCurve: 'continuous',
                backgroundColor: colors.surfaceRaised,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 18,
                gap: 14,
              }}>
              <View style={{ gap: 2 }}>
                <AuraText variant="overline" tone="accent" style={{ fontSize: 10 }}>
                  Distribución real
                </AuraText>
                <AuraText variant="title">Familias disponibles</AuraText>
              </View>

              <View style={{ gap: 10 }}>
                {OLFACTORY_FAMILY_ORDER.map((family) => {
                  const accent = familyAccents[family];
                  const Icon = OLFACTORY_FAMILY_META[family].icon;
                  const count = familyCounts[family];
                  const ratio =
                    assignedProducts.length > 0
                      ? Math.max((count / assignedProducts.length) * 100, count > 0 ? 14 : 0)
                      : 0;

                  return (
                    <View
                      key={family}
                      style={{
                        borderRadius: radii.md,
                        backgroundColor: colors.background,
                        borderWidth: 1,
                        borderColor: colors.border,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        gap: 8,
                      }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: radii.pill,
                              backgroundColor: accent.soft,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}>
                            <Icon size={14} color={accent.strong} strokeWidth={2.1} />
                          </View>
                          <AuraText variant="bodyStrong" style={{ fontSize: 15 }}>
                            {accent.label}
                          </AuraText>
                        </View>

                        {productsLoading ? (
                          <ShimmerBlock height={18} width={44} radius={radii.pill} />
                        ) : (
                          <View
                            style={{
                              borderRadius: radii.pill,
                              backgroundColor: count > 0 ? accent.soft : colors.surface,
                              paddingHorizontal: 10,
                              paddingVertical: 3,
                            }}>
                            <AuraText
                              variant="caption"
                              style={{
                                fontFamily: fontFamily.sansSemiBold,
                                color: count > 0 ? accent.strong : colors.textMuted,
                              }}>
                              {count} {count === 1 ? 'asignada' : 'asignadas'}
                            </AuraText>
                          </View>
                        )}
                      </View>

                      <View
                        style={{
                          height: 5,
                          borderRadius: radii.pill,
                          backgroundColor: colors.surface,
                          overflow: 'hidden',
                        }}>
                        <View
                          style={{
                            width: `${ratio}%`,
                            height: '100%',
                            borderRadius: radii.pill,
                            backgroundColor: accent.strong,
                          }}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </Animated.View>

          {/* Block 4: Recent Conversations (Prepared for Real Chat Hook Integration) */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(160)}>
            <View style={{ gap: 12 }}>
              <SellerSectionHeader
                eyebrow="Seguimiento"
                title="Conversaciones recientes"
                actionLabel="Bandeja"
                onAction={onOpenInquiries}
              />

              {conversationsLoading ? (
                <View style={{ gap: 10 }}>
                  <ShimmerBlock height={78} radius={radii.lg} />
                  <ShimmerBlock height={78} radius={radii.lg} />
                </View>
              ) : conversationsError ? (
                <View
                  style={{
                    borderRadius: radii.xl,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    padding: 16,
                    gap: 10,
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <AlertCircle size={18} color={colors.danger} />
                    <AuraText variant="bodyStrong">No se pudieron cargar las consultas</AuraText>
                  </View>
                  <AuraText variant="caption" tone="secondary">
                    {conversationsError}
                  </AuraText>
                  {onRetryConversations ? (
                    <Button
                      label="Reintentar"
                      variant="outline"
                      icon={RefreshCw}
                      onPress={onRetryConversations}
                    />
                  ) : null}
                </View>
              ) : recentConversations.length > 0 ? (
                <View style={{ gap: 10 }}>
                  {recentConversations.map((conversation) => (
                    <TactileCard
                      key={conversation.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Conversación con ${conversation.clientName} sobre ${conversation.productName}`}
                      onPress={() =>
                        onSelectConversation
                          ? onSelectConversation(conversation.id)
                          : onOpenInquiries()
                      }
                      style={[
                        {
                          borderRadius: radii.lg,
                          borderCurve: 'continuous',
                          backgroundColor: colors.surfaceRaised,
                          borderWidth: 1,
                          borderColor: conversation.unread ? colors.accent : colors.border,
                          padding: 12,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                        },
                        shadows.soft,
                      ]}>
                      <PerfumeStudioFrame
                        imageKey={conversation.productImageKey}
                        width={54}
                        height={60}
                        padding={6}
                        radius={radii.md}
                      />

                      <View style={{ flex: 1, gap: 3 }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}>
                          <AuraText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                            {conversation.clientName}
                          </AuraText>
                          {conversation.updatedAtLabel ? (
                            <AuraText variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
                              {conversation.updatedAtLabel}
                            </AuraText>
                          ) : null}
                        </View>

                        <AuraText
                          variant="caption"
                          tone="accent"
                          numberOfLines={1}
                          style={{ fontFamily: fontFamily.sansSemiBold }}>
                          {conversation.productName}
                        </AuraText>

                        {conversation.lastMessagePreview ? (
                          <AuraText variant="caption" tone="secondary" numberOfLines={1}>
                            {conversation.lastMessagePreview}
                          </AuraText>
                        ) : null}
                      </View>

                      <ChevronRight size={18} color={colors.textMuted} />
                    </TactileCard>
                  ))}
                </View>
              ) : (
                <View
                  style={{
                    borderRadius: radii.xl,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 18,
                    gap: 12,
                  }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: radii.pill,
                        backgroundColor: colors.surfaceRaised,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <MessagesSquare size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <AuraText variant="bodyStrong">Sin conversaciones recientes para mostrar</AuraText>
                      <AuraText variant="caption" tone="secondary">
                        Aquí se listarán los mensajes entrantes de tus clientes al integrar la bandeja real.
                      </AuraText>
                    </View>
                  </View>

                  <TactileCard
                    accessibilityRole="button"
                    accessibilityLabel="Ir a la pestaña de consultas"
                    onPress={onOpenInquiries}
                    style={{
                      alignSelf: 'flex-start',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      borderRadius: radii.pill,
                      backgroundColor: colors.surfaceRaised,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                    }}>
                    <AuraText variant="label" tone="brand" style={{ fontSize: 13 }}>
                      Abrir Consultas
                    </AuraText>
                    <ArrowRight size={14} color={colors.primary} />
                  </TactileCard>
                </View>
              )}
            </View>
          </Animated.View>

          {/* Block 5: Summarized Assigned Products List */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(210)}>
            <View style={{ gap: 12 }}>
              <SellerSectionHeader
                eyebrow="Portafolio"
                title="Tus productos"
                actionLabel="Ver todos"
                onAction={onOpenProducts}
              />

              {productsLoading ? (
                <View style={{ gap: 10 }}>
                  <ShimmerBlock height={82} radius={radii.lg} />
                  <ShimmerBlock height={82} radius={radii.lg} />
                  <ShimmerBlock height={82} radius={radii.lg} />
                </View>
              ) : productsError ? (
                <View
                  style={{
                    borderRadius: radii.xl,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    padding: 16,
                    gap: 10,
                  }}>
                  <AuraText variant="bodyStrong">Error al consultar tus productos</AuraText>
                  <AuraText variant="caption" tone="secondary">
                    {productsError}
                  </AuraText>
                  {onRetryProducts ? (
                    <Button
                      label="Reintentar"
                      variant="primary"
                      icon={RefreshCw}
                      onPress={onRetryProducts}
                    />
                  ) : null}
                </View>
              ) : previewProducts.length > 0 ? (
                <View style={{ gap: 10 }}>
                  {previewProducts.map((product) => (
                    <TactileCard
                      key={product.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${product.name} de ${product.brand}`}
                      onPress={() => onSelectProduct(product)}
                      style={[
                        {
                          borderRadius: radii.lg,
                          borderCurve: 'continuous',
                          backgroundColor: colors.surfaceRaised,
                          borderWidth: 1,
                          borderColor: colors.border,
                          padding: 11,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                        },
                        shadows.soft,
                      ]}>
                      <PerfumeStudioFrame
                        imageKey={product.imageKey}
                        width={60}
                        height={66}
                        padding={6}
                        radius={radii.md}
                        family={product.family}
                      />

                      <View style={{ flex: 1, gap: 4 }}>
                        <AuraText variant="overline" tone="muted" numberOfLines={1} style={{ fontSize: 9.5 }}>
                          {product.brand}
                        </AuraText>
                        <AuraText
                          numberOfLines={1}
                          style={{
                            fontFamily: fontFamily.serifSemiBold,
                            fontSize: 20,
                            lineHeight: 23,
                            color: colors.textPrimary,
                          }}>
                          {product.name}
                        </AuraText>
                        <FamilyBadge family={product.family} compact />
                      </View>

                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <AuraText
                          style={{
                            fontFamily: fontFamily.sansBold,
                            fontSize: 15,
                            color: colors.primary,
                          }}>
                          {formatFragrancePrice(product.price, product.currency)}
                        </AuraText>
                        <ChevronRight size={17} color={colors.textMuted} />
                      </View>
                    </TactileCard>
                  ))}
                </View>
              ) : (
                <View
                  style={{
                    borderRadius: radii.xl,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surfaceRaised,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 18,
                    gap: 8,
                  }}>
                  <AuraText variant="bodyStrong">Sin productos activos disponibles</AuraText>
                  <AuraText variant="caption" tone="secondary">
                    No hay fragancias activas autorizadas para tu cuenta.
                  </AuraText>
                  {onRetryProducts ? (
                    <Button
                      label="Actualizar productos"
                      variant="outline"
                      icon={RefreshCw}
                      onPress={onRetryProducts}
                    />
                  ) : null}
                </View>
              )}
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SellerSectionHeader({
  eyebrow,
  title,
  actionLabel,
  onAction,
}: {
  eyebrow: string;
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: spacing.md,
      }}>
      <View style={{ flex: 1 }}>
        <AuraText variant="overline" tone="accent" style={{ fontSize: 10 }}>
          {eyebrow}
        </AuraText>
        <AuraText variant="title" style={{ marginTop: 2 }}>
          {title}
        </AuraText>
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={states.hitSlop}
          onPress={onAction}
          style={({ pressed }) => ({
            paddingVertical: 4,
            opacity: pressed ? states.pressedOpacity : 1,
          })}>
          <AuraText variant="label" tone="accent" style={{ fontSize: 13.5 }}>
            {actionLabel}
          </AuraText>
        </Pressable>
      ) : null}
    </View>
  );
}
