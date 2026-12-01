import {
  AlertCircle,
  ArrowLeft,
  Droplets,
  MessageCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import {
  colors,
  familyAccents,
  fontFamily,
  palette,
  radii,
  shadows,
  spacing,
  states,
} from '@/shared/theme';
import { AuraText, Button, Surface } from '@/shared/ui';

import {
  FamilyBadge,
  PerfumeStudioFrame,
  ShimmerBlock,
  TactileCard,
} from './product-primitives';
import {
  clampIntensity,
  formatFragrancePrice,
  formatGenderLabel,
  formatIntensityDescriptor,
  type FragranceDetailItem,
  OLFACTORY_FAMILY_META,
} from './product-view-types';

export type FragranceDetailViewProps = {
  fragrance: FragranceDetailItem | null;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onBack: () => void;
  /**
   * Callback prepared for the real chat creation/navigation use case.
   * When omitted, tapping the CTA informs honestly that advisor chat connects via the chat hook.
   */
  onConsultAdvisor?: (fragrance: FragranceDetailItem) => void;
  consultingAdvisor?: boolean;
  showAdvisorAction?: boolean;
};

type PyramidStage = 'top' | 'heart' | 'base';

const PYRAMID_STAGE_META: Record<
  PyramidStage,
  { title: string; subtitle: string; badgeBg: string; badgeFg: string }
> = {
  top: {
    title: 'Notas de salida',
    subtitle: 'Primer acorde luminoso al contacto con la piel',
    badgeBg: palette.nectar,
    badgeFg: palette.wine,
  },
  heart: {
    title: 'Notas de corazón',
    subtitle: 'El alma aromática que define la personalidad',
    badgeBg: palette.muse,
    badgeFg: palette.canvas,
  },
  base: {
    title: 'Notas de fondo',
    subtitle: 'Fijación profunda y memoria duradera de la estela',
    badgeBg: palette.wine,
    badgeFg: palette.canvas,
  },
};

export function FragranceDetailView({
  fragrance,
  loading = false,
  error = null,
  onRetry,
  onBack,
  onConsultAdvisor,
  consultingAdvisor = false,
  showAdvisorAction = true,
}: FragranceDetailViewProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const [activeStage, setActiveStage] = useState<PyramidStage>('top');
  const [pendingChatNotice, setPendingChatNotice] = useState(false);

  const horizontalPadding = width >= 640 ? spacing.xl : 18;
  const isShort = height < 720;
  const heroBottleHeight = isShort ? 214 : height >= 850 ? 262 : 238;

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xxxl,
            gap: 16,
          }}>
          <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: 16 }}>
            <BackCircleButton onPress={onBack} />
            <ShimmerBlock height={heroBottleHeight + 36} radius={radii.xl} />
            <ShimmerBlock height={18} width="36%" radius={radii.pill} />
            <ShimmerBlock height={38} width="76%" radius={radii.md} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <ShimmerBlock height={62} style={{ flex: 1 }} />
              <ShimmerBlock height={62} style={{ flex: 1 }} />
              <ShimmerBlock height={62} style={{ flex: 1 }} />
            </View>
            <ShimmerBlock height={110} radius={radii.lg} />
            <ShimmerBlock height={210} radius={radii.xl} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (error || !fragrance) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            flex: 1,
            paddingHorizontal: horizontalPadding,
            paddingTop: spacing.sm,
            maxWidth: 640,
            width: '100%',
            alignSelf: 'center',
          }}>
          <BackCircleButton onPress={onBack} />
          <View style={{ flex: 1, justifyContent: 'center', paddingBottom: spacing.xxxl }}>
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
                <AlertCircle size={22} color={error ? colors.danger : colors.primary} />
              </View>
              <AuraText variant="title">
                {error ? 'No se pudo cargar la fragancia' : 'Fragancia no disponible'}
              </AuraText>
              <AuraText tone="secondary">
                {error ??
                  'No encontramos una fragancia activa para este identificador.'}
              </AuraText>
              {onRetry ? (
                <Button label="Reintentar" variant="primary" icon={RefreshCw} onPress={onRetry} />
              ) : (
                <Button label="Volver" variant="outline" onPress={onBack} />
              )}
            </Surface>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const familyAccent = familyAccents[fragrance.family];
  const FamilyIcon = OLFACTORY_FAMILY_META[fragrance.family].icon;
  const intensity = clampIntensity(fragrance.intensity);

  const handleConsultPress = () => {
    if (onConsultAdvisor) {
      setPendingChatNotice(false);
      onConsultAdvisor(fragrance);
    } else {
      setPendingChatNotice(true);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: spacing.xs + 2,
          paddingBottom: showAdvisorAction ? 124 + insets.bottom : spacing.xxl + insets.bottom,
        }}>
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: 18 }}>
          {/* Block 1: Balanced Protagonist Bottle Showcase */}
          <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(360)}>
            <View
              style={{
                borderRadius: radii.xl,
                borderCurve: 'continuous',
                backgroundColor: familyAccent.soft,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
                gap: 12,
                overflow: 'hidden',
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <BackCircleButton onPress={onBack} elevatedSurface />
                <FamilyBadge family={fragrance.family} />
              </View>

              <View style={{ alignItems: 'center', paddingBottom: 4 }}>
                <PerfumeStudioFrame
                  imageKey={fragrance.imageKey}
                  height={heroBottleHeight}
                  width={Math.min(width - horizontalPadding * 2 - 48, 272)}
                  padding={16}
                  radius={radii.xl}
                  family={fragrance.family}
                  accessibilityLabel={`Fotografía de ${fragrance.name} de ${fragrance.brand}`}
                  style={shadows.soft}
                />
              </View>
            </View>
          </Animated.View>

          {/* Block 2: Brand, Name, Price & 3-Tile Specs Bento */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(60)}>
            <View style={{ gap: 14 }}>
              <View style={{ gap: 4 }}>
                <AuraText
                  variant="overline"
                  tone="accent"
                  style={{ fontSize: 11.5, letterSpacing: 2.3 }}>
                  {fragrance.brand}
                </AuraText>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: spacing.md,
                  }}>
                  <AuraText
                    accessibilityRole="header"
                    style={{
                      flex: 1,
                      minWidth: 200,
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: isShort ? 32 : 36,
                      lineHeight: isShort ? 35 : 39,
                      letterSpacing: -0.7,
                      color: colors.textPrimary,
                    }}>
                    {fragrance.name}
                  </AuraText>

                  <View
                    style={{
                      borderRadius: radii.pill,
                      backgroundColor: colors.surfaceInverse,
                      paddingHorizontal: spacing.lg,
                      paddingVertical: 7,
                    }}>
                    <AuraText
                      style={{
                        fontFamily: fontFamily.sansBold,
                        fontSize: 18,
                        lineHeight: 22,
                        color: colors.textOnInverse,
                      }}>
                      {formatFragrancePrice(fragrance.price, fragrance.currency)}
                    </AuraText>
                  </View>
                </View>
              </View>

              {/* Gender, Volume & Concentration Bento Strip */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <SpecTile
                  label="Género"
                  value={formatGenderLabel(fragrance.gender, 'editorial')}
                />
                <SpecTile label="Volumen" value={`${fragrance.volumeMl} ml`} />
                <SpecTile label="Concentración" value={fragrance.concentration} />
              </View>
            </View>
          </Animated.View>

          {/* Block 3: Description */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(110)}>
            <Surface
              tone="raised"
              radius="lg"
              padding="lg"
              style={{ borderWidth: 1, borderColor: colors.border, gap: 6 }}>
              <AuraText variant="overline" tone="muted" style={{ fontSize: 10.5 }}>
                Acorde e inspiración
              </AuraText>
              <AuraText tone="primary" style={{ lineHeight: 24 }}>
                {fragrance.description}
              </AuraText>
            </Surface>
          </Animated.View>

          {/* Block 4: 3-Level Visual Olfactory Pyramid (Salida, Corazón, Fondo) */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(160)}>
            <View
              style={{
                borderRadius: radii.xl,
                borderCurve: 'continuous',
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 18,
                gap: 14,
              }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}>
                <View style={{ flex: 1 }}>
                  <AuraText variant="overline" tone="accent">
                    Arquitectura aromática
                  </AuraText>
                  <AuraText variant="title" style={{ marginTop: 2 }}>
                    Pirámide olfativa
                  </AuraText>
                </View>

                <OlfactoryPyramidGraphic activeStage={activeStage} />
              </View>

              <View style={{ gap: 10 }}>
                <PyramidTierCard
                  stage="top"
                  notes={fragrance.topNotes}
                  selected={activeStage === 'top'}
                  onSelect={() => setActiveStage('top')}
                />
                <PyramidTierCard
                  stage="heart"
                  notes={fragrance.heartNotes}
                  selected={activeStage === 'heart'}
                  onSelect={() => setActiveStage('heart')}
                />
                <PyramidTierCard
                  stage="base"
                  notes={fragrance.baseNotes}
                  selected={activeStage === 'base'}
                  onSelect={() => setActiveStage('base')}
                />
              </View>
            </View>
          </Animated.View>

          {/* Block 5: 5-Level Intensity Meter + Family & Occasion Bento */}
          <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(210)}>
            <View style={{ gap: 12 }}>
              {/* 5-level intensity card */}
              <View
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={`Intensidad ${intensity} de 5, ${formatIntensityDescriptor(intensity)}`}
                accessibilityValue={{ min: 1, max: 5, now: intensity }}
                style={{
                  borderRadius: radii.lg,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surfaceRaised,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.md,
                }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Droplets size={15} color={colors.accent} />
                    <AuraText variant="overline" tone="accent" style={{ fontSize: 10.5 }}>
                      Intensidad · {intensity}/5
                    </AuraText>
                  </View>
                  <AuraText variant="bodyStrong">{formatIntensityDescriptor(intensity)}</AuraText>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 36 }}>
                  {([1, 2, 3, 4, 5] as const).map((step) => {
                    const active = step <= intensity;
                    const barHeight = 12 + step * 4.5;
                    return (
                      <View
                        key={step}
                        style={{
                          width: 10,
                          height: barHeight,
                          borderRadius: radii.pill,
                          backgroundColor: active ? colors.primary : colors.border,
                        }}
                      />
                    );
                  })}
                </View>
              </View>

              {/* Family & Recommended Occasion Bento Pair */}
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: radii.lg,
                    borderCurve: 'continuous',
                    backgroundColor: familyAccent.soft,
                    padding: 15,
                    gap: 8,
                  }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: radii.pill,
                      backgroundColor: colors.surfaceRaised,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <FamilyIcon size={17} color={familyAccent.strong} strokeWidth={2} />
                  </View>
                  <AuraText variant="overline" style={{ fontSize: 10, color: familyAccent.strong }}>
                    Familia
                  </AuraText>
                  <AuraText
                    style={{
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: 22,
                      lineHeight: 25,
                      color: colors.textPrimary,
                    }}>
                    {familyAccent.label}
                  </AuraText>
                  <AuraText variant="caption" style={{ color: familyAccent.strong }}>
                    {OLFACTORY_FAMILY_META[fragrance.family].shortMood}
                  </AuraText>
                </View>

                <View
                  style={{
                    flex: 1.15,
                    borderRadius: radii.lg,
                    borderCurve: 'continuous',
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 15,
                    gap: 8,
                  }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: radii.pill,
                      backgroundColor: colors.highlightSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Sparkles size={17} color={colors.primary} strokeWidth={2} />
                  </View>
                  <AuraText variant="overline" tone="accent" style={{ fontSize: 10 }}>
                    Ocasión ideal
                  </AuraText>
                  <AuraText
                    style={{
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: 21,
                      lineHeight: 24,
                      color: colors.textPrimary,
                    }}>
                    {fragrance.occasion ?? 'Uso versátil de día y ocasión especial'}
                  </AuraText>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      </ScrollView>

      {/* Prominent Advisor Consultation Bottom Bar */}
      {showAdvisorAction ? (
        <View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: colors.surfaceRaised,
              borderTopWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: horizontalPadding,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 12) + 4,
            },
            shadows.floating,
          ]}>
          <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: 8 }}>
            {pendingChatNotice ? (
              <AuraText
                variant="caption"
                tone="secondary"
                accessibilityLiveRegion="polite"
                style={{ textAlign: 'center' }}>
                La apertura del chat contextualizado se activará al integrar el hook de conversaciones.
              </AuraText>
            ) : null}
            <Button
              label="Consultar con un asesor"
              variant="primary"
              icon={MessageCircle}
              fullWidth
              loading={consultingAdvisor}
              onPress={handleConsultPress}
            />
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function BackCircleButton({
  onPress,
  elevatedSurface = false,
}: {
  onPress: () => void;
  elevatedSurface?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver"
      hitSlop={states.hitSlop}
      onPress={onPress}
      style={({ pressed }) => ({
        width: states.minTouchTarget,
        height: states.minTouchTarget,
        borderRadius: radii.pill,
        backgroundColor: elevatedSurface ? colors.surfaceRaised : colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? states.pressedOpacity : 1,
      })}>
      <ArrowLeft size={20} color={colors.primary} />
    </Pressable>
  );
}

function SpecTile({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flex: 1,
        borderRadius: radii.md,
        borderCurve: 'continuous',
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 10,
        paddingVertical: 11,
        gap: 3,
      }}>
      <AuraText variant="overline" tone="muted" numberOfLines={1} style={{ fontSize: 9.5, letterSpacing: 1.4 }}>
        {label}
      </AuraText>
      <AuraText
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.82}
        style={{
          fontFamily: fontFamily.sansSemiBold,
          fontSize: 13.5,
          lineHeight: 18,
          color: colors.textPrimary,
        }}>
        {value}
      </AuraText>
    </View>
  );
}

function OlfactoryPyramidGraphic({ activeStage }: { activeStage: PyramidStage }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 76, height: 64, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={76} height={64} viewBox="0 0 76 64">
        {/* Apex: Salida */}
        <Path
          d="M38 4 L51 22 H25 Z"
          fill={palette.copper}
          opacity={activeStage === 'top' ? 1 : 0.42}
        />
        {/* Heart: Corazón */}
        <Path
          d="M22.5 26 H53.5 L62 42 H14 Z"
          fill={palette.muse}
          opacity={activeStage === 'heart' ? 1 : 0.42}
        />
        {/* Base: Fondo */}
        <Path
          d="M11.5 46 H64.5 L73 61 H3 Z"
          fill={palette.wine}
          opacity={activeStage === 'base' ? 1 : 0.42}
        />
      </Svg>
    </View>
  );
}

function PyramidTierCard({
  stage,
  notes,
  selected,
  onSelect,
}: {
  stage: PyramidStage;
  notes: readonly string[];
  selected: boolean;
  onSelect: () => void;
}) {
  const meta = PYRAMID_STAGE_META[stage];

  return (
    <TactileCard
      scaleTo={0.985}
      accessibilityRole="button"
      accessibilityLabel={`${meta.title}: ${notes.join(', ')}`}
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={{
        borderRadius: radii.md,
        borderCurve: 'continuous',
        backgroundColor: colors.surfaceRaised,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? colors.accent : colors.border,
        padding: 13,
        gap: 8,
      }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}>
        <View
          style={{
            borderRadius: radii.pill,
            backgroundColor: meta.badgeBg,
            paddingHorizontal: 10,
            paddingVertical: 3,
          }}>
          <AuraText
            variant="caption"
            style={{
              fontFamily: fontFamily.sansSemiBold,
              fontSize: 11.5,
              color: meta.badgeFg,
            }}>
            {meta.title}
          </AuraText>
        </View>
        <AuraText variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>
          {meta.subtitle}
        </AuraText>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {notes.length > 0 ? (
          notes.map((note) => (
            <View
              key={note}
              style={{
                borderRadius: radii.pill,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}>
              <AuraText
                variant="caption"
                style={{ fontFamily: fontFamily.sansMedium, color: colors.textPrimary }}>
                {note}
              </AuraText>
            </View>
          ))
        ) : (
          <AuraText variant="caption" tone="muted">
            Sin notas registradas
          </AuraText>
        )}
      </View>
    </TactileCard>
  );
}
