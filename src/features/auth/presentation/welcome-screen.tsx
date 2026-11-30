import { router, useFocusEffect } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useCallback, useEffect, useRef } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  colors,
  familyAccents,
  fontFamily,
  type OlfactoryFamilyKey,
  radii,
  shadows,
  spacing,
} from "@/shared/theme";
import { AuraText, Button, ScentDiffusion } from "@/shared/ui";

const FAMILIES: OlfactoryFamilyKey[] = ["floral", "citrus", "woody", "amber"];
const EXIT_NAVIGATION_DELAY_MS = 170;
const MAX_HERO_SIZE = 340;

export function WelcomeScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const paddingTop = insets.top + spacing.sm;
  const paddingBottom = insets.bottom + spacing.md;
  const paddingLeft = insets.left + spacing.lg;
  const paddingRight = insets.right + spacing.lg;
  const availableWidth = Math.max(1, width - paddingLeft - paddingRight);
  const usableHeight = Math.max(1, height - paddingTop - paddingBottom);
  const isWide = availableWidth >= 540;
  const isShort = usableHeight < 620;

  // Keep the approved artwork scale; never stretch it to fill the screen.
  const artSize = Math.min(
    MAX_HERO_SIZE,
    availableWidth * 0.84,
    usableHeight * (isShort ? 0.32 : 0.38),
  );
  const archWidth = artSize * 0.76;
  const archHeight = artSize * 0.84;

  // On taller/wider screens, give the editorial content the extra presence.
  const titleFontSize = isWide
    ? Math.min(78, Math.max(54, Math.round(usableHeight * 0.074)))
    : Math.min(58, Math.max(40, Math.round(usableHeight * 0.072)));
  const titleLineHeight = Math.round(titleFontSize * 1.04);
  const descriptionFontSize = isWide ? 22 : isShort ? 15 : 17;
  const descriptionLineHeight = Math.round(descriptionFontSize * 1.48);
  const sectionGap = isShort ? 12 : 16;
  const actionGap = isShort ? 16 : 24;
  const chipFontSize = isWide ? 16 : 13;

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
      router.push("/login");
      return;
    }

    exitProgress.set(
      withTiming(1, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      }),
    );

    timerRef.current = setTimeout(() => {
      router.push("/login");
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
      {/* Architectural background wash */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -height * 0.08,
          right: -width * 0.22,
          width: width * 0.92,
          height: height * 0.44,
          borderRadius: radii.pill,
          backgroundColor: colors.surface,
          opacity: 0.72,
        }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop,
          paddingBottom,
          paddingLeft,
          paddingRight,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={enterItem(60)}>
          <Animated.View
            style={contentTransitionStyle}
            className="flex-row items-center justify-between"
          >
            <View
              accessibilityRole="header"
              accessibilityLabel="Aura, Tu esencia, tu estilo"
            >
              <View
                className="flex-row items-center"
                style={{ gap: spacing.sm }}
              >
                <AuraText
                  style={{
                    fontFamily: fontFamily.serifSemiBold,
                    fontSize: 26,
                    lineHeight: 30,
                    letterSpacing: 7.5,
                    color: colors.primary,
                  }}
                >
                  AURA
                </AuraText>
                <View
                  style={{
                    width: 5,
                    height: 5,
                    backgroundColor: colors.highlight,
                    transform: [{ rotate: "45deg" }],
                  }}
                />
              </View>
              <View
                className="flex-row items-center"
                style={{ gap: spacing.sm, marginTop: spacing.xxs }}
              >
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
                  style={{ fontSize: 9.5, letterSpacing: 2.6 }}
                >
                  Tu esencia, tu estilo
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
              }}
            >
              <AuraText
                variant="caption"
                style={{
                  fontFamily: fontFamily.serifItalic,
                  fontSize: 14,
                  lineHeight: 16,
                  color: colors.textSecondary,
                }}
              >
                Perfumería
              </AuraText>
            </View>
          </Animated.View>
        </Animated.View>

        {/* Only the artwork region absorbs remaining vertical space. */}
        <View
          style={{
            flexGrow: 1,
            flexShrink: 0,
            justifyContent: "center",
            paddingVertical: sectionGap,
          }}
        >
          <Animated.View
            entering={
              reduceMotion ? undefined : FadeIn.duration(680).delay(140)
            }
          >
            <Animated.View
              style={[
                {
                  width: artSize,
                  height: artSize,
                  alignSelf: "center",
                  alignItems: "center",
                },
                heroTransitionStyle,
              ]}
            >
              {/* Sculptural apothecary arch framing the crystal flacon */}
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  bottom: 0,
                  width: archWidth,
                  height: archHeight,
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
                  position: "absolute",
                  bottom: spacing.sm,
                  width: archWidth - spacing.lg * 2,
                  height: archHeight - spacing.lg,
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
        </View>

        <View style={{ flexShrink: 0, gap: sectionGap }}>
          <Animated.View style={contentTransitionStyle}>
            <Animated.View entering={enterItem(240)}>
              <AuraText
                accessibilityRole="header"
                style={{
                  fontFamily: fontFamily.serifSemiBold,
                  fontSize: titleFontSize,
                  lineHeight: titleLineHeight,
                  letterSpacing: -0.9,
                  color: colors.textPrimary,
                }}
              >
                Tu esencia.{"\n"}
                <AuraText
                  style={{
                    fontFamily: fontFamily.serifItalic,
                    fontSize: titleFontSize,
                    lineHeight: titleLineHeight,
                    letterSpacing: -0.6,
                    color: colors.accent,
                  }}
                >
                  Tu historia.
                </AuraText>
              </AuraText>
            </Animated.View>

            <Animated.View
              entering={enterItem(330)}
              style={{
                marginTop: isWide ? 20 : 12,
                maxWidth: isWide ? 520 : 380,
              }}
            >
              <AuraText
                tone="secondary"
                style={{
                  fontSize: descriptionFontSize,
                  lineHeight: descriptionLineHeight,
                }}
              >
                Descubre fragancias que conectan contigo y encuentra tu próxima
                esencia con asesoría personalizada.
              </AuraText>
            </Animated.View>
          </Animated.View>

          <Animated.View
            entering={enterItem(420)}
            className="flex-row flex-wrap"
            style={[contentTransitionStyle, { gap: isWide ? 12 : spacing.sm }]}
            accessible
            accessibilityLabel="Familias olfativas: Floral, Cítrica, Amaderada y Ambarada"
          >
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
                  paddingVertical: isWide ? 10 : spacing.xs + 2,
                  paddingHorizontal: isWide ? 16 : spacing.md,
                }}
              >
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
                    fontSize: chipFontSize,
                    lineHeight: Math.round(chipFontSize * 1.4),
                    color: familyAccents[family].strong,
                  }}
                >
                  {familyAccents[family].label}
                </AuraText>
              </View>
            ))}
          </Animated.View>
        </View>

        <View style={{ marginTop: actionGap }}>
          <Animated.View
            entering={enterItem(500)}
            style={[contentTransitionStyle, shadows.soft]}
          >
            <Button
              label="Comenzar"
              variant="primary"
              icon={ArrowRight}
              fullWidth
              accessibilityHint="Abre la pantalla de inicio de sesión"
              onPress={handleStart}
            />
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}
