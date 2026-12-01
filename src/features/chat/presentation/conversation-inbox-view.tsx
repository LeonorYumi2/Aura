import {
  AlertCircle,
  ArrowRight,
  ChevronRight,
  Compass,
  MessagesSquare,
  RefreshCw,
  Sparkles,
} from 'lucide-react-native';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  EntranceBlock,
  PerfumeStudioFrame,
  ShimmerBlock,
  TactileCard,
} from '@/features/products/presentation';
import {
  colors,
  familyAccents,
  fontFamily,
  radii,
  shadows,
  spacing,
} from '@/shared/theme';
import { AuraText, Button, usePillBarInset } from '@/shared/ui';

import { ChatEmptyIllustration, InitialsAvatar } from './chat-empty-illustration';
import {
  type ChatViewerRole,
  type ConversationInboxItem,
  formatInboxTimestamp,
} from './chat-view-types';

export type ConversationInboxViewProps = {
  role: ChatViewerRole;
  conversations: readonly ConversationInboxItem[];
  loading?: boolean;
  error?: string | null;
  connectionNotice?: string | null;
  onRetry?: () => void;
  onSelectConversation: (conversation: ConversationInboxItem) => void;
  /** Optional catalog shortcut rendered on the client inbox intro & empty state. */
  onExploreCatalog?: () => void;
  withTabBar?: boolean;
};

export function ConversationInboxView({
  role,
  conversations,
  loading = false,
  error = null,
  connectionNotice = null,
  onRetry,
  onSelectConversation,
  onExploreCatalog,
  withTabBar = true,
}: ConversationInboxViewProps) {
  const { width } = useWindowDimensions();
  const tabBarInset = usePillBarInset();

  const horizontalPadding = width >= 640 ? spacing.xl : 18;
  const maxContainerWidth = 720;
  const isClient = role === 'client';
  const introAccentSize = Math.min(140, Math.floor(width * 0.38));

  return (
    <SafeAreaView
      edges={withTabBar ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.xs + 2,
          paddingBottom: withTabBar ? tabBarInset + spacing.xl : spacing.xxl,
        }}>
        <View style={{ width: '100%', maxWidth: maxContainerWidth, alignSelf: 'center', gap: 18 }}>
          {/* Block 1: Editorial Amber Muse Header */}
          <EntranceBlock variant="fade" duration={340}>
            <View style={{ gap: spacing.xs }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 }}>
                <AuraText
                  style={{
                    fontFamily: fontFamily.serifSemiBold,
                    fontSize: 17,
                    lineHeight: 20,
                    letterSpacing: 5,
                    color: colors.primary,
                  }}>
                  AURA
                </AuraText>
                <View
                  style={{
                    width: 4.5,
                    height: 4.5,
                    backgroundColor: colors.highlight,
                    transform: [{ rotate: '45deg' }],
                  }}
                />
                <AuraText variant="overline" tone="accent" style={{ fontSize: 10, letterSpacing: 1.9 }}>
                  {isClient ? 'Asesoría personal' : 'Bandeja del asesor'}
                </AuraText>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}>
                <AuraText variant="headline" accessibilityRole="header" style={{ flex: 1 }}>
                  {isClient ? 'Tus conversaciones' : 'Consultas recibidas'}
                </AuraText>

                {!loading && conversations.length > 0 ? (
                  <View
                    style={{
                      borderRadius: radii.pill,
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.border,
                      paddingHorizontal: spacing.md,
                      paddingVertical: 5,
                      marginBottom: 3,
                    }}>
                    <AuraText
                      variant="caption"
                      tone="brand"
                      style={{ fontFamily: fontFamily.sansSemiBold }}>
                      {conversations.length}{' '}
                      {conversations.length === 1 ? 'conversación' : 'conversaciones'}
                    </AuraText>
                  </View>
                ) : null}
              </View>
            </View>
          </EntranceBlock>

          {/* Block 2: Role-Specific Introductory Identity Card */}
          <EntranceBlock duration={360} delay={50}>
            {isClient ? (
              <View
                style={[
                  {
                    borderRadius: radii.xl,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surfaceInverse,
                    padding: 18,
                    gap: 12,
                    overflow: 'hidden',
                  },
                  shadows.soft,
                ]}>
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    right: -28,
                    bottom: -28,
                    width: introAccentSize,
                    height: introAccentSize,
                    borderRadius: radii.pill,
                    backgroundColor: colors.accent,
                    opacity: 0.25,
                  }}
                />

                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radii.pill,
                      backgroundColor: colors.highlightSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Sparkles size={18} color={colors.primary} strokeWidth={2} />
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <AuraText
                      style={{
                        fontFamily: fontFamily.serifSemiBold,
                        fontSize: 22,
                        lineHeight: 25,
                        color: colors.textOnInverse,
                      }}>
                      Diálogo en torno a cada esencia
                    </AuraText>
                    <AuraText
                      variant="caption"
                      style={{ color: colors.textOnInverse, opacity: 0.84, lineHeight: 19 }}>
                      Tus consultas quedan vinculadas al perfume elegido para recibir orientación
                      directa sobre sus notas, fijación y ocasión ideal.
                    </AuraText>
                  </View>
                </View>

                {onExploreCatalog && conversations.length > 0 ? (
                  <TactileCard
                    fitContent
                    accessibilityRole="button"
                    accessibilityLabel="Explorar catálogo para iniciar otra consulta"
                    onPress={onExploreCatalog}
                    style={{
                      alignSelf: 'flex-start',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 7,
                      borderRadius: radii.pill,
                      backgroundColor: colors.highlightSoft,
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                    }}>
                    <Compass size={14} color={colors.textOnAccent} strokeWidth={2.1} />
                    <AuraText variant="label" style={{ fontSize: 13, color: colors.textOnAccent }}>
                      Consultar otra fragancia
                    </AuraText>
                  </TactileCard>
                ) : null}
              </View>
            ) : (
              <View
                style={{
                  borderRadius: radii.xl,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  padding: 18,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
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
                    width: 42,
                    height: 42,
                    borderRadius: radii.pill,
                    backgroundColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <MessagesSquare size={19} color={colors.textOnInverse} strokeWidth={2} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <AuraText
                    style={{
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: 22,
                      lineHeight: 25,
                      color: colors.textPrimary,
                    }}>
                    Asesoría por fragancia
                  </AuraText>
                  <AuraText variant="caption" tone="primary" style={{ lineHeight: 18 }}>
                    Cada conversación identifica el perfume consultado para responder con precisión
                    sobre su pirámide e intensidad.
                  </AuraText>
                </View>
              </View>
            )}
          </EntranceBlock>

          {connectionNotice && !error ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AuraText variant="caption" tone="secondary" accessibilityLiveRegion="polite" style={{ flex: 1 }}>
                {connectionNotice}
              </AuraText>
              {onRetry ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Actualizar conversaciones"
                  hitSlop={spacing.sm}
                  onPress={onRetry}>
                  <RefreshCw size={18} color={colors.primary} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* Block 3: Loading Skeleton, Error + Retry, Animated SVG Empty State, or List */}
          {loading ? (
            <View accessibilityLabel="Cargando conversaciones" style={{ gap: 12 }}>
              {Array.from({ length: 4 }).map((_, index) => (
                <View
                  key={index}
                  style={{
                    borderRadius: radii.xl,
                    backgroundColor: colors.surfaceRaised,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 13,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}>
                  <ShimmerBlock width={64} height={74} radius={radii.md} />
                  <View style={{ flex: 1, gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                      <ShimmerBlock width="52%" height={16} radius={radii.sm} />
                      <ShimmerBlock width={42} height={12} radius={radii.pill} />
                    </View>
                    <ShimmerBlock width="64%" height={18} radius={radii.pill} />
                    <ShimmerBlock width="88%" height={14} radius={radii.sm} />
                  </View>
                </View>
              ))}
            </View>
          ) : error ? (
            <View
              style={{
                borderRadius: radii.xl,
                borderCurve: 'continuous',
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.borderStrong,
                padding: spacing.xl,
                gap: spacing.md,
              }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: radii.pill,
                  backgroundColor: colors.surfaceRaised,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AlertCircle size={22} color={colors.danger} />
              </View>
              <AuraText variant="title">No pudimos cargar tus conversaciones</AuraText>
              <AuraText tone="secondary">{error}</AuraText>
              {onRetry ? (
                <Button label="Reintentar" variant="primary" icon={RefreshCw} onPress={onRetry} />
              ) : null}
            </View>
          ) : conversations.length === 0 ? (
            <EntranceBlock duration={380} delay={90}>
              <View
                style={{
                  borderRadius: radii.xl,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surfaceRaised,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: spacing.xl,
                  paddingVertical: spacing.xl + 4,
                  alignItems: 'center',
                  gap: 12,
                }}>
                <ChatEmptyIllustration size={144} />

                <AuraText
                  style={{
                    fontFamily: fontFamily.serifSemiBold,
                    fontSize: 26,
                    lineHeight: 30,
                    color: colors.textPrimary,
                    textAlign: 'center',
                  }}>
                  {isClient ? 'Aún no has iniciado consultas' : 'Aún no hay consultas recibidas'}
                </AuraText>

                <AuraText
                  tone="secondary"
                  style={{ textAlign: 'center', maxWidth: 320, fontSize: 14.5, lineHeight: 21 }}>
                  {isClient
                    ? 'Abre la ficha de una fragancia en el catálogo y pulsa “Consultar con un asesor” para comenzar.'
                    : 'Cuando un cliente inicie una conversación sobre alguno de tus perfumes asignados, aparecerá en esta bandeja.'}
                </AuraText>

                {isClient && onExploreCatalog ? (
                  <View style={{ marginTop: 6 }}>
                    <Button
                      label="Explorar fragancias"
                      variant="primary"
                      icon={ArrowRight}
                      onPress={onExploreCatalog}
                    />
                  </View>
                ) : onRetry ? (
                  <View style={{ marginTop: 6 }}>
                    <Button
                      label="Actualizar bandeja"
                      variant="outline"
                      icon={RefreshCw}
                      onPress={onRetry}
                    />
                  </View>
                ) : null}
              </View>
            </EntranceBlock>
          ) : (
            <View style={{ gap: 12 }}>
              {conversations.map((item, index) => (
                <EntranceBlock
                  key={item.id}
                  duration={320}
                  delay={Math.min(index * 45, 240)}>
                  <ConversationInboxCard
                    item={item}
                    onPress={() => onSelectConversation(item)}
                  />
                </EntranceBlock>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ConversationInboxCard({
  item,
  onPress,
}: {
  item: ConversationInboxItem;
  onPress: () => void;
}) {
  const unread = item.unreadCount ?? 0;
  const timeLabel = formatInboxTimestamp(item.lastMessageAt ?? item.updatedAt);
  const familyAccent = item.productFamily ? familyAccents[item.productFamily] : null;
  const productLabel = item.productBrand
    ? `${item.productBrand} · ${item.productName}`
    : item.productName;
  const rawLastMessage = item.lastMessageText ?? item.lastMessage;
  const previewText = rawLastMessage?.trim() || 'Conversación vinculada a esta fragancia';

  return (
    <TactileCard
      fitContent
      accessibilityRole="button"
      accessibilityLabel={`Conversación con ${item.counterpartName} sobre ${item.productName}${unread ? `, ${unread} sin leer` : ''}`}
      onPress={onPress}
      style={[
        {
          borderRadius: radii.xl,
          borderCurve: 'continuous',
          backgroundColor: colors.surfaceRaised,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 13,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
        },
        shadows.soft,
      ]}>
      {/* Local JPG perfume photograph + counterpart initials badge */}
      <View style={{ width: 66, height: 76 }}>
        <PerfumeStudioFrame
          imageKey={item.productImageKey}
          width={64}
          height={74}
          padding={6}
          radius={radii.md}
          family={item.productFamily ?? undefined}
          accessibilityLabel={`Perfume ${item.productName}`}
        />
        <View style={{ position: 'absolute', right: -4, bottom: -3 }}>
          <InitialsAvatar name={item.counterpartName} size={27} inverse />
        </View>
      </View>

      <View style={{ flex: 1, gap: 5 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}>
          <AuraText
            numberOfLines={1}
            style={{
              flex: 1,
              fontFamily: fontFamily.sansSemiBold,
              fontSize: 16,
              lineHeight: 20,
              color: colors.textPrimary,
            }}>
            {item.counterpartName}
          </AuraText>

          {unread > 0 ? (
            <View
              style={{
                minWidth: 20,
                paddingHorizontal: spacing.xs,
                borderRadius: radii.pill,
                backgroundColor: colors.primary,
                alignItems: 'center',
              }}>
              <AuraText variant="caption" tone="inverse" style={{ fontSize: 11, lineHeight: 20 }}>
                {unread > 99 ? '99+' : unread}
              </AuraText>
            </View>
          ) : null}
          {timeLabel ? (
            <AuraText variant="caption" tone="muted" style={{ fontSize: 12 }}>
              {timeLabel}
            </AuraText>
          ) : null}
        </View>

        <View
          style={{
            alignSelf: 'flex-start',
            borderRadius: radii.md,
            backgroundColor: familyAccent ? familyAccent.soft : colors.surface,
            paddingHorizontal: 10,
            paddingVertical: 3,
            maxWidth: '100%',
          }}>
          <AuraText
            variant="caption"
            style={{
              fontFamily: fontFamily.sansSemiBold,
              fontSize: 11.5,
              lineHeight: 16,
              color: familyAccent ? familyAccent.strong : colors.accent,
            }}>
            {productLabel}
          </AuraText>
        </View>

        <AuraText
          variant="caption"
          tone={rawLastMessage?.trim() ? 'secondary' : 'muted'}
          numberOfLines={2}
          style={{ fontSize: 13.5, lineHeight: 18 }}>
          {previewText}
        </AuraText>
      </View>

      <ChevronRight size={18} color={colors.textMuted} />
    </TactileCard>
  );
}
