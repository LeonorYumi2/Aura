import { router, useFocusEffect } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useCallback, useEffect, useRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  colors,
  familyAccents,
  fontFamily,
  type OlfactoryFamilyKey,
  radii,
  shadows,
  spacing,
} from '@/shared/theme';
import { AuraText, Button, ScentDiffusion } from '@/shared/ui';

const FAMILIES: OlfactoryFamilyKey[] = ['floral', 'citrus', 'woody', 'amber'];
const EXIT_NAVIGATION_DELAY_MS = 170;

export function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const isCompact = height < 750;
  const isShort = height < 680;
  const artSize = Math.round(
    Math.min(width * 0.78, height * (isShort ? 0.28 : isCompact ? 0.33 : 0.37), 324),
  );
  const archWidth = Math.min(width - spacing.xl * 2, 360);
  const archHeight = Math.round(artSize * 0.92);

  const exitProgress = useSharedValue(0);
  const isNavigatingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      isNavigatingRef.current = false;
      exitProgress.set(
        withTiming(0, {
          duration: reduceMotion ? 0 : 260,
          easing: Easing.out(Easing.quad),
        }),
      );
    }, [exitProgress, reduceMotion]),
  );

  const handleStart = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;

    if (reduceMotion) {
      router.push('/login');
      return;
    }

    exitProgress.set(
      withTiming(1, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      }),
    );

    timerRef.current = setTimeout(() => {
      router.push('/login');
    }, EXIT_NAVIGATION_DELAY_MS);
  };

  const heroTransitionStyle = useAnimatedStyle(() => {
    const p = exitProgress.get();
    return {
      opacity: 1 - p * 0.82,
      transform: [{ translateY: -p * 14 }, { scale: 1 + p * 0.035 }],
    };
  });

  const contentTransitionStyle = useAnimatedStyle(() => {
    const p = exitProgress.get();
    return {
      opacity: 1 - p * 0.88,
      transform: [{ translateY: -p * 8 }],
    };
  });

  const enterItem = (delayMs: number) =>
    reduceMotion ? undefined : FadeInDown.duration(520).delay(delayMs);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Subtle architectural background wash eliminating top emptiness */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -height * 0.08,
          right: -width * 0.22,
          width: width * 0.92,
          height: height * 0.44,
          borderRadius: radii.pill,
          backgroundColor: colors.surface,
          opacity: 0.72,
        }}
      />

      <View
        style={{
          flex: 1,
          justifyContent: 'space-between',
          paddingTop: insets.top + (isShort ? spacing.sm : spacing.md),
          paddingBottom: Math.max(insets.bottom, spacing.md) + (isShort ? spacing.sm : spacing.lg),
          paddingHorizontal: spacing.xl,
        }}>
        {/* Zone 1: Custom typographic Aura wordmark lockup */}
        <Animated.View entering={enterItem(60)}>
          <Animated.View
            style={contentTransitionStyle}
            className="flex-row items-center justify-between">
            <View accessibilityRole="header" accessibilityLabel="Aura, Atelier Olfativo">
              <View className="flex-row items-center" style={{ gap: spacing.sm }}>
                <AuraText
                  style={{
                    fontFamily: fontFamily.serifSemiBold,
                    fontSize: 26,
                    lineHeight: 30,
                    letterSpacing: 7.5,
                    color: colors.primary,
                  }}>
                  AURA
                </AuraText>
                <View
                  style={{
                    width: 5,
                    height: 5,
                    backgroundColor: colors.highlight,
                    transform: [{ rotate: '45deg' }],
                  }}
                />
              </View>
              <View
                className="flex-row items-center"
                style={{ gap: spacing.sm, marginTop: spacing.xxs }}>
                <View
                  style={{
                    width: 22,
                    height: 1,
                    backgroundColor: colors.borderStrong,
                  }}
                />
                <AuraText
                  variant="overline"
                  tone="accent"
                  style={{ fontSize: 9.5, letterSpacing: 2.6 }}>
                  Atelier olfativo
                </AuraText>
              </View>
            </View>

            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs + 1,
                borderRadius: radii.pill,
                backgroundColor: colors.surfaceRaised,
                borderWidth: 1,
                borderColor: colors.border,
              }}>
              <AuraText
                variant="caption"
                style={{
                  fontFamily: fontFamily.serifItalic,
                  fontSize: 14,
                  lineHeight: 16,
                  color: colors.textSecondary,
                }}>
                Perfumería de autor
              </AuraText>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Zone 2: Protagonist perfume flacon & sillage stage */}
        <Animated.View
          entering={reduceMotion ? undefined : FadeIn.duration(680).delay(140)}
          style={{ alignItems: 'center', justifyContent: 'center', marginVertical: spacing.xs }}>
          <Animated.View
            style={[
              {
                width: archWidth,
                height: archHeight,
                alignItems: 'center',
                justifyContent: 'center',
              },
              heroTransitionStyle,
            ]}>
            {/* Sculptural apothecary arch framing the crystal flacon */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: 0,
                width: Math.min(archWidth * 0.84, 286),
                height: Math.round(archHeight * 0.86),
                backgroundColor: colors.surface,
                borderTopLeftRadius: radii.pill,
                borderTopRightRadius: radii.pill,
                borderBottomLeftRadius: radii.xl,
                borderBottomRightRadius: radii.xl,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                bottom: spacing.sm,
                width: Math.min(archWidth * 0.76, 258),
                height: Math.round(archHeight * 0.78),
                borderTopLeftRadius: radii.pill,
                borderTopRightRadius: radii.pill,
                borderBottomLeftRadius: radii.lg,
                borderBottomRightRadius: radii.lg,
                borderWidth: 1,
                borderColor: colors.surfaceRaised,
                opacity: 0.75,
              }}
            />

            <ScentDiffusion size={artSize} variant="hero" />
          </Animated.View>
        </Animated.View>

        {/* Zone 3: Cohesive editorial copy, olfactory families & primary CTA */}
        <Animated.View style={contentTransitionStyle}>
          <Animated.View entering={enterItem(240)}>
            <AuraText
              accessibilityRole="header"
              style={{
                fontFamily: fontFamily.serifSemiBold,
                fontSize: isShort ? 38 : isCompact ? 42 : 48,
                lineHeight: isShort ? 41 : isCompact ? 45 : 51,
                letterSpacing: -0.9,
                color: colors.textPrimary,
              }}>
              Tu esencia.{'\n'}
              <AuraText
                style={{
                  fontFamily: fontFamily.serifItalic,
                  fontSize: isShort ? 38 : isCompact ? 42 : 48,
                  lineHeight: isShort ? 41 : isCompact ? 45 : 51,
                  letterSpacing: -0.6,
                  color: colors.accent,
                }}>
                Tu historia.
              </AuraText>
            </AuraText>
          </Animated.View>

          <Animated.View
            entering={enterItem(330)}
            style={{ marginTop: isShort ? spacing.sm : spacing.md, maxWidth: 344 }}>
            <AuraText
              tone="secondary"
              style={{
                fontSize: isShort ? 15 : 16,
                lineHeight: isShort ? 22 : 24,
              }}>
              Descubre fragancias que conectan contigo y encuentra tu próxima esencia con asesoría
              personalizada.
            </AuraText>
          </Animated.View>

          {/* Olfactory family chips */}
          <Animated.View
            entering={enterItem(420)}
            className="flex-row flex-wrap"
            style={{
              gap: spacing.sm,
              marginTop: isShort ? spacing.md : spacing.lg,
            }}
            accessible
            accessibilityLabel="Familias olfativas: Floral, Cítrica, Amaderada y Ambarada">
            {FAMILIES.map((family) => (
              <View
                key={family}
                className="flex-row items-center"
                style={{
                  gap: spacing.xs + 2,
                  backgroundColor: familyAccents[family].soft,
                  borderRadius: radii.pill,
                  borderWidth: 1,
                  borderColor: colors.surfaceRaised,
                  paddingVertical: spacing.xs + 2,
                  paddingHorizontal: spacing.md,
                }}>
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: familyAccents[family].strong,
                  }}
                />
                <AuraText
                  variant="caption"
                  style={{
                    fontFamily: fontFamily.sansMedium,
                    color: familyAccents[family].strong,
                  }}>
                  {familyAccents[family].label}
                </AuraText>
              </View>
            ))}
          </Animated.View>

          {/* Primary CTA */}
          <Animated.View
            entering={enterItem(500)}
            style={[{ marginTop: isShort ? spacing.lg : spacing.xl }, shadows.soft]}>
            <Button
              label="Comenzar"
              variant="primary"
              icon={ArrowRight}
              fullWidth
              accessibilityHint="Abre la pantalla de inicio de sesión"
              onPress={handleStart}
            />
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}
