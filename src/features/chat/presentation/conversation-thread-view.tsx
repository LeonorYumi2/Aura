import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  RefreshCw,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  type FlatListProps,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  FamilyBadge,
  formatFragrancePrice,
  PerfumeStudioFrame,
  ShimmerBlock,
  TactileCard,
} from '@/features/products/presentation';
import {
  colors,
  fontFamily,
  radii,
  shadows,
  spacing,
  states,
  typography,
} from '@/shared/theme';
import { AuraText, Button, Surface } from '@/shared/ui';

import { InitialsAvatar } from './chat-empty-illustration';
import { ChatTypingIndicator } from './chat-typing-indicator';
import {
  buildChronologicalTimeline,
  type ChatProductContext,
  type ChatThreadMessage,
  type ChatViewerRole,
  type ChronologicalTimelineEntry,
  DEFAULT_CLIENT_QUICK_PROMPTS,
} from './chat-view-types';

const READ_VISIBILITY = { minimumViewTime: 350, viewAreaCoveragePercentThreshold: 50 };

export type ConversationThreadViewProps = {
  onVisibleIncoming?: (ids: string[]) => void;
  counterpartTyping?: boolean;
  viewerRole: ChatViewerRole;
  /** Optional authenticated user ID used to resolve `isOwn` when messages carry `senderId`. */
  currentUserId?: string | null;
  counterpartName: string;
  product: ChatProductContext | null;
  messages: readonly ChatThreadMessage[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  sending?: boolean;
  sendError?: string | null;
  connectionNotice?: string | null;
  onRefreshAfterSendError?: () => void;
  onDismissSendError?: () => void;
  onSendMessage?: (body: string) => void | Promise<unknown>;
  onRetryMessage?: (message: ChatThreadMessage) => void;
  onBack: () => void;
  onPressProduct?: () => void;
  /** Optional controlled composer draft. Falls back to internal state when omitted. */
  draft?: string;
  onChangeDraft?: (value: string) => void;
  /** Quick questions shown exclusively to clients; tapping fills input without sending. */
  quickPrompts?: readonly string[];
};

export function ConversationThreadView({
  viewerRole,
  onVisibleIncoming,
  counterpartTyping = false,
  currentUserId = null,
  counterpartName,
  product,
  messages,
  loading = false,
  error = null,
  onRetry,
  sending = false,
  sendError = null,
  connectionNotice = null,
  onRefreshAfterSendError,
  onDismissSendError,
  onSendMessage,
  onRetryMessage,
  onBack,
  onPressProduct,
  draft: controlledDraft,
  onChangeDraft,
  quickPrompts = DEFAULT_CLIENT_QUICK_PROMPTS,
}: ConversationThreadViewProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const [internalDraft, setInternalDraft] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [unwiredSendNotice, setUnwiredSendNotice] = useState(false);
  // Remains false during initial history mount so historical messages do not animate;
  // switches to true on the next animation frame so newly arriving messages animate smoothly.
  const [animateNewMessages, setAnimateNewMessages] = useState(false);

  const inputRef = useRef<TextInput>(null);
  const listRef = useRef<FlatList<ChronologicalTimelineEntry>>(null);
  const previousCountRef = useRef(0);
  const sendingRef = useRef(false);
  const draftRevision = useRef(0);

  const horizontalPadding = width >= 640 ? spacing.xl : 16;
  const isClient = viewerRole === 'client';
  const activeDraft = controlledDraft ?? internalDraft;
  const trimmedDraft = activeDraft.trim();
  const canSend = trimmedDraft.length > 0 && !sending && !loading && !error;

  const setDraftValue = (next: string) => {
    draftRevision.current += 1;
    if (controlledDraft === undefined) setInternalDraft(next);
    onChangeDraft?.(next);
    if (unwiredSendNotice) setUnwiredSendNotice(false);
  };

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    const frame = requestAnimationFrame(() => {
      setAnimateNewMessages(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [loading]);

  const [visibleEntries, setVisibleEntries] = useState<ChatThreadMessage[]>([]);
  const onViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<ChronologicalTimelineEntry>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    setVisibleEntries(viewableItems.flatMap(({ item, isViewable }) =>
      isViewable && item.type === 'message' ? [item.message] : [],
    ));
  }, []);

  useEffect(() => {
    if (!onVisibleIncoming || !currentUserId || loading || error) return;
    onVisibleIncoming(visibleEntries.flatMap(({ id, senderId }) =>
      senderId && senderId !== currentUserId ? [id] : [],
    ));
  }, [currentUserId, error, loading, onVisibleIncoming, visibleEntries]);

  const timeline = useMemo(
    () => buildChronologicalTimeline(messages, currentUserId),
    [messages, currentUserId],
  );

  useEffect(() => {
    if (loading || timeline.length === 0) {
      previousCountRef.current = messages.length;
      return;
    }
    const hadMessages = previousCountRef.current > 0;
    const grew = messages.length > previousCountRef.current;
    previousCountRef.current = messages.length;

    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({
        animated: hadMessages && grew && !reduceMotion,
      });
    }, 40);
    return () => clearTimeout(timer);
  }, [loading, messages.length, reduceMotion, timeline.length]);

  const handleSelectQuickPrompt = (prompt: string) => {
    setDraftValue(prompt);
    inputRef.current?.focus();
  };

  const handlePressSend = async () => {
    if (!canSend || sendingRef.current) return;
    if (!onSendMessage) {
      setUnwiredSendNotice(true);
      return;
    }
    const revision = draftRevision.current;
    sendingRef.current = true;
    try {
      await onSendMessage(trimmedDraft);
      if (draftRevision.current === revision) setDraftValue('');
    } catch {
      // Keep the original draft, including any edits made while sending.
    } finally {
      sendingRef.current = false;
    }
  };

  const refreshNotice = sendError ? onRefreshAfterSendError : connectionNotice ? onRetry : undefined;

  const displayCounterpart = counterpartName.trim() || (isClient ? 'Asesor Aura' : 'Cliente Aura');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {/* Top Conversation Header: Back button, Initials Avatar & Real Name */}
        <View
          style={{
            backgroundColor: colors.surfaceRaised,
            borderBottomWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: horizontalPadding,
            paddingVertical: 10,
          }}>
          <View
            style={{
              width: '100%',
              maxWidth: 720,
              alignSelf: 'center',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              hitSlop={states.hitSlop}
              onPress={onBack}
              style={({ pressed }) => ({
                width: states.minTouchTarget,
                height: states.minTouchTarget,
                borderRadius: radii.pill,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? states.pressedOpacity : 1,
              })}>
              <ArrowLeft size={20} color={colors.primary} />
            </Pressable>

            {loading && !counterpartName.trim() ? (
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <ShimmerBlock width={42} height={42} radius={radii.pill} />
                <View style={{ flex: 1, gap: 6 }}>
                  <ShimmerBlock width="52%" height={18} radius={radii.sm} />
                  <ShimmerBlock width="34%" height={12} radius={radii.pill} />
                </View>
              </View>
            ) : (
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                <InitialsAvatar name={displayCounterpart} size={42} inverse />
                <View style={{ flex: 1, gap: 1 }}>
                  <AuraText
                    accessibilityRole="header"
                    numberOfLines={1}
                    style={{
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: 22,
                      lineHeight: 25,
                      color: colors.textPrimary,
                    }}>
                    {displayCounterpart}
                  </AuraText>
                  <AuraText variant="overline" tone="accent" style={{ fontSize: 9.5, letterSpacing: 1.8 }}>
                    {isClient ? 'Asesor olfativo' : 'Consulta de cliente'}
                  </AuraText>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Contextual Fragrance Card */}
        {loading && !product ? (
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              paddingTop: 10,
              paddingBottom: 4,
            }}>
            <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
              <ShimmerBlock height={68} radius={radii.lg} />
            </View>
          </View>
        ) : product ? (
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              paddingTop: 10,
              paddingBottom: 6,
            }}>
            <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
              <ContextualPerfumeCard product={product} onPress={onPressProduct} />
            </View>
          </View>
        ) : null}

        {/* Thread Body: Skeleton, Error, Empty Prompt, or Chronological Message Stream */}
        <View style={{ flex: 1 }}>
          {loading ? (
            <View
              accessibilityLabel="Cargando mensajes de la conversación"
              style={{
                flex: 1,
                paddingHorizontal: horizontalPadding,
                paddingTop: 18,
                gap: 14,
                maxWidth: 720,
                width: '100%',
                alignSelf: 'center',
              }}>
              <View style={{ alignSelf: 'center' }}>
                <ShimmerBlock width={76} height={22} radius={radii.pill} />
              </View>
              <View style={{ alignSelf: 'flex-start', width: '74%' }}>
                <ShimmerBlock height={64} radius={radii.lg} />
              </View>
              <View style={{ alignSelf: 'flex-end', width: '68%' }}>
                <ShimmerBlock height={54} radius={radii.lg} />
              </View>
              <View style={{ alignSelf: 'flex-start', width: '62%' }}>
                <ShimmerBlock height={58} radius={radii.lg} />
              </View>
            </View>
          ) : error ? (
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                paddingHorizontal: horizontalPadding,
                maxWidth: 560,
                width: '100%',
                alignSelf: 'center',
              }}>
              <Surface
                tone="base"
                radius="xl"
                style={{ borderWidth: 1, borderColor: colors.borderStrong, gap: spacing.md }}>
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
                <AuraText variant="title">No pudimos abrir la conversación</AuraText>
                <AuraText tone="secondary">{error}</AuraText>
                {onRetry ? (
                  <Button label="Reintentar" variant="primary" icon={RefreshCw} onPress={onRetry} />
                ) : null}
              </Surface>
            </View>
          ) : timeline.length === 0 ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: 'center',
                paddingHorizontal: horizontalPadding,
                paddingVertical: spacing.xl,
              }}>
              <View
                style={{
                  maxWidth: 440,
                  width: '100%',
                  alignSelf: 'center',
                  borderRadius: radii.xl,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: spacing.xl,
                  alignItems: 'center',
                  gap: 10,
                }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: radii.pill,
                    backgroundColor: colors.highlightSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Sparkles size={19} color={colors.primary} strokeWidth={2} />
                </View>
                <AuraText
                  style={{
                    fontFamily: fontFamily.serifSemiBold,
                    fontSize: 24,
                    lineHeight: 28,
                    color: colors.textPrimary,
                    textAlign: 'center',
                  }}>
                  {isClient ? 'Inicia tu consulta personalizada' : 'Conversación sin mensajes aún'}
                </AuraText>
                <AuraText
                  variant="caption"
                  tone="secondary"
                  style={{ textAlign: 'center', fontSize: 13.5, lineHeight: 20 }}>
                  {isClient
                    ? 'Escribe tu pregunta o elige una sugerencia rápida abajo para editarla antes de enviar.'
                    : 'Envía una orientación sobre las notas o la ocasión recomendada de esta fragancia.'}
                </AuraText>
              </View>
            </ScrollView>
          ) : (
            <FlatList
              ref={listRef}
              data={timeline}
              viewabilityConfig={READ_VISIBILITY}
              onViewableItemsChanged={onViewableItemsChanged}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingTop: 10,
                paddingBottom: 14,
              }}
              renderItem={({ item }) => (
                <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }}>
                  {item.type === 'date' ? (
                    <DateSeparator label={item.label} />
                  ) : (
                    <MessageBubbleRow
                      message={item.message}
                      groupedWithPrevious={item.groupedWithPrevious}
                      groupedWithNext={item.groupedWithNext}
                      timeLabel={item.timeLabel}
                      animateOnMount={animateNewMessages && !reduceMotion}
                      onRetryMessage={onRetryMessage}
                    />
                  )}
                </View>
              )}
            />
          )}
        </View>

        {/* Bottom Composer Area: Quick Prompts (Client only), Send Error & Input Bar */}
        <View
          style={{
            backgroundColor: colors.surfaceRaised,
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingTop: 10,
            paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 10) + 2,
            gap: 8,
          }}>
          {counterpartTyping ? <ChatTypingIndicator padding={horizontalPadding} /> : null}

          {/* Send error or connection notice */}
          {sendError || connectionNotice || unwiredSendNotice ? (
            <View
              style={{
                paddingHorizontal: horizontalPadding,
                width: '100%',
                maxWidth: 720,
                alignSelf: 'center',
              }}>
              <View
                style={{
                  borderRadius: radii.md,
                  borderWidth: 1,
                  borderColor: sendError ? colors.danger : colors.borderStrong,
                  backgroundColor: colors.surface,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}>
                <AlertCircle size={16} color={sendError ? colors.danger : colors.primary} />
                <AuraText
                  variant="caption"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={{
                    flex: 1,
                    color: sendError ? colors.danger : colors.textSecondary,
                  }}>
                  {sendError ??
                    connectionNotice ??
                    'El envío de mensajes no está disponible en este momento.'}
                </AuraText>
                {refreshNotice ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Actualizar historial"
                    hitSlop={states.hitSlop}
                    onPress={refreshNotice}>
                    <RefreshCw size={16} color={colors.primary} />
                  </Pressable>
                ) : onDismissSendError || unwiredSendNotice ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar aviso"
                    hitSlop={states.hitSlop}
                    onPress={() => {
                      setUnwiredSendNotice(false);
                      onDismissSendError?.();
                    }}>
                    <X size={15} color={colors.textSecondary} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* Client-only Quick Prompt Chips (populate input without auto-sending) */}
          {isClient && quickPrompts.length > 0 && !error ? (
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="handled"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                gap: 8,
              }}>
              {quickPrompts.map((prompt) => {
                const selected = activeDraft === prompt;
                return (
                  <TactileCard
                    key={prompt}
                    scaleTo={0.97}
                    accessibilityRole="button"
                    accessibilityLabel={`Completar pregunta: ${prompt}`}
                    accessibilityHint="Copia la pregunta en el campo de texto sin enviarla"
                    onPress={() => handleSelectQuickPrompt(prompt)}
                    style={{
                      borderRadius: radii.pill,
                      backgroundColor: selected ? colors.highlightSoft : colors.surface,
                      borderWidth: 1,
                      borderColor: selected ? colors.highlight : colors.borderStrong,
                      paddingHorizontal: 13,
                      paddingVertical: 7,
                    }}>
                    <AuraText
                      variant="caption"
                      style={{
                        fontFamily: fontFamily.sansMedium,
                        fontSize: 12.5,
                        color: colors.primary,
                      }}>
                      {prompt}
                    </AuraText>
                  </TactileCard>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Text Composer + Lucide Send Button */}
          <View
            style={{
              paddingHorizontal: horizontalPadding,
              width: '100%',
              maxWidth: 720,
              alignSelf: 'center',
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: 10,
            }}>
            <View
              style={{
                flex: 1,
                minHeight: states.minTouchTarget,
                maxHeight: 118,
                borderRadius: radii.xl,
                borderCurve: 'continuous',
                borderWidth: inputFocused ? 1.5 : 1,
                borderColor: inputFocused ? colors.focus : colors.borderStrong,
                backgroundColor: colors.background,
                paddingHorizontal: 16,
                paddingVertical: Platform.OS === 'ios' ? 10 : 6,
                justifyContent: 'center',
              }}>
              <TextInput
                ref={inputRef}
                value={activeDraft}
                onChangeText={setDraftValue}
                placeholder="Escribe tu mensaje..."
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Campo de mensaje"
                editable={!loading && !error}
                multiline
                maxLength={4000}
                selectionColor={colors.accent}
                cursorColor={colors.accent}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                style={[
                  typography.body,
                  {
                    color: colors.textPrimary,
                    maxHeight: 96,
                    paddingTop: 0,
                    paddingBottom: 0,
                  },
                ]}
              />
            </View>

            <TactileCard
              scaleTo={0.93}
              accessibilityRole="button"
              accessibilityLabel="Enviar mensaje"
              accessibilityState={{ disabled: !canSend, busy: sending }}
              disabled={!canSend}
              onPress={() => void handlePressSend()}
              style={{
                width: states.minTouchTarget,
                height: states.minTouchTarget,
                borderRadius: radii.pill,
                backgroundColor: canSend ? colors.primary : colors.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              {sending ? (
                <ActivityIndicator size="small" color={colors.textOnInverse} />
              ) : (
                <SendHorizontal
                  size={19}
                  color={canSend ? colors.textOnInverse : colors.textMuted}
                  strokeWidth={2.1}
                />
              )}
            </TactileCard>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ContextualPerfumeCard({
  product,
  onPress,
}: {
  product: ChatProductContext;
  onPress?: () => void;
}) {
  const details: string[] = [];
  if (product.concentration) details.push(product.concentration);
  if (product.volumeMl) details.push(`${product.volumeMl} ml`);
  if (product.price != null) details.push(formatFragrancePrice(product.price, product.currency));

  const body = (
    <View
      style={[
        {
          borderRadius: radii.lg,
          borderCurve: 'continuous',
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.borderStrong,
          padding: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 11,
        },
        shadows.soft,
      ]}>
      <PerfumeStudioFrame
        imageKey={product.imageKey}
        width={48}
        height={54}
        padding={5}
        radius={radii.sm}
        family={product.family ?? undefined}
        accessibilityLabel={`Perfume consultado: ${product.name}`}
      />

      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <AuraText variant="overline" tone="accent" style={{ fontSize: 9.5, letterSpacing: 1.7 }}>
            {product.brand ? `${product.brand} · Perfume consultado` : 'Perfume consultado'}
          </AuraText>
        </View>

        <AuraText
          numberOfLines={1}
          style={{
            fontFamily: fontFamily.serifSemiBold,
            fontSize: 19,
            lineHeight: 22,
            color: colors.textPrimary,
          }}>
          {product.name}
        </AuraText>

        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 1 }}>
          {product.family ? <FamilyBadge family={product.family} compact /> : null}
          {details.length > 0 ? (
            <AuraText variant="caption" tone="secondary" numberOfLines={1} style={{ fontSize: 12 }}>
              {details.join(' · ')}
            </AuraText>
          ) : null}
        </View>
      </View>

      {onPress ? (
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: radii.pill,
            backgroundColor: colors.surfaceRaised,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <ArrowUpRight size={15} color={colors.primary} strokeWidth={2.1} />
        </View>
      ) : null}
    </View>
  );

  if (!onPress) return body;

  return (
    <TactileCard
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={`Ver ficha de ${product.name}`}
      onPress={onPress}>
      {body}
    </TactileCard>
  );
}

function DateSeparator({ label }: { label: string }) {
  return (
    <View
      accessibilityRole="header"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        marginVertical: 12,
      }}>
      <View style={{ height: 1, width: 28, backgroundColor: colors.border }} />
      <View
        style={{
          borderRadius: radii.pill,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: 12,
          paddingVertical: 4,
        }}>
        <AuraText
          variant="caption"
          tone="secondary"
          style={{ fontFamily: fontFamily.sansSemiBold, fontSize: 11.5 }}>
          {label}
        </AuraText>
      </View>
      <View style={{ height: 1, width: 28, backgroundColor: colors.border }} />
    </View>
  );
}

const NEW_MESSAGE_ENTER = FadeInDown.duration(220);

function MessageBubbleRow({
  message,
  groupedWithPrevious,
  groupedWithNext,
  timeLabel,
  animateOnMount,
  onRetryMessage,
}: {
  message: ChatThreadMessage;
  groupedWithPrevious: boolean;
  groupedWithNext: boolean;
  timeLabel: string;
  animateOnMount: boolean;
  onRetryMessage?: (message: ChatThreadMessage) => void;
}) {
  // Locked once per mounted bubble so historical items stay static while new arrivals animate.
  const [shouldAnimate] = useState(animateOnMount);
  const isOwn = Boolean(message.isOwn);
  const isSending = message.status === 'sending';
  const hasError = message.status === 'error';

  return (
    <View>
      <Animated.View
        entering={shouldAnimate ? NEW_MESSAGE_ENTER : undefined}
        collapsable={false}>
        <View
          collapsable={false}
          style={{
            alignItems: isOwn ? 'flex-end' : 'flex-start',
            marginTop: groupedWithPrevious ? 4 : 11,
          }}>
          <View
            style={{
              maxWidth: '82%',
              borderTopLeftRadius: !isOwn && groupedWithPrevious ? 8 : 20,
              borderTopRightRadius: isOwn && groupedWithPrevious ? 8 : 20,
              borderBottomLeftRadius: isOwn ? 20 : groupedWithNext ? 8 : 5,
              borderBottomRightRadius: !isOwn ? 20 : groupedWithNext ? 8 : 5,
              borderCurve: 'continuous',
              backgroundColor: isOwn ? colors.primary : colors.surface,
              borderWidth: isOwn ? 0 : 1,
              borderColor: colors.borderStrong,
              paddingHorizontal: 14,
              paddingTop: 10,
              paddingBottom: 8,
              overflow: 'hidden',
            }}>
            {/* Soft Nectar tint layer on received messages */}
            {!isOwn ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  left: 0,
                  backgroundColor: colors.highlightSoft,
                  opacity: 0.48,
                }}
              />
            ) : null}

            <AuraText
              style={{
                fontSize: 15.5,
                lineHeight: 22,
                color: isOwn ? colors.textOnInverse : colors.textPrimary,
              }}>
              {message.body}
            </AuraText>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 6,
                marginTop: 4,
              }}>
              {isSending ? (
                <AuraText
                  variant="caption"
                  style={{
                    fontSize: 11,
                    lineHeight: 14,
                    color: isOwn ? colors.highlightSoft : colors.textSecondary,
                  }}>
                  Enviando...
                </AuraText>
              ) : (
                <AuraText
                  variant="caption"
                  style={{
                    fontSize: 11,
                    lineHeight: 14,
                    color: isOwn ? colors.highlightSoft : colors.textSecondary,
                  }}>
                  {timeLabel}
                </AuraText>
              )}
            </View>
          </View>

          {hasError ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginTop: 4,
                paddingHorizontal: 4,
              }}>
              <AlertCircle size={13} color={colors.danger} />
              <AuraText variant="caption" style={{ fontSize: 12, color: colors.danger }}>
                No se pudo enviar.
              </AuraText>
              {onRetryMessage ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Reintentar envío de este mensaje"
                  hitSlop={states.hitSlop}
                  onPress={() => onRetryMessage(message)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    opacity: pressed ? states.pressedOpacity : 1,
                  })}>
                  <RotateCcw size={12} color={colors.primary} />
                  <AuraText
                    variant="caption"
                    tone="brand"
                    style={{ fontFamily: fontFamily.sansSemiBold, fontSize: 12 }}>
                    Reintentar
                  </AuraText>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}
