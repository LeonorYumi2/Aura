import { Image } from 'expo-image';
import { UserRound } from 'lucide-react-native';
import { useEffect, useMemo, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import {
  colors,
  familyAccents,
  fontFamily,
  motion,
  type OlfactoryFamilyKey,
  radii,
  spacing,
  states,
} from '@/shared/theme';
import { AuraText, ScentDiffusion } from '@/shared/ui';

import { resolvePerfumeImage } from './perfume-images';
import {
  formatGenderLabel,
  type FragranceGenderInput,
  OLFACTORY_FAMILY_META,
} from './product-view-types';

function flattenViewStyle(style?: StyleProp<ViewStyle>): ViewStyle {
  if (!style) return {};
  if (Array.isArray(style)) {
    const merged: ViewStyle = {};
    for (const entry of style) {
      Object.assign(merged, flattenViewStyle(entry as StyleProp<ViewStyle>));
    }
    return merged;
  }
  if (typeof style === 'object') {
    return { ...(style as ViewStyle) };
  }
  return {};
}

const OUTER_LAYOUT_KEYS = new Set<keyof ViewStyle>([
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'width',
  'minWidth',
  'maxWidth',
  'alignSelf',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'marginHorizontal',
  'marginVertical',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'zIndex',
]);

function splitCardStyles(style?: StyleProp<ViewStyle>): {
  outerStyle: ViewStyle;
  innerStyle: ViewStyle;
} {
  const flat = flattenViewStyle(style);
  const outerStyle: ViewStyle = {};
  const innerStyle: ViewStyle = {};

  for (const [key, value] of Object.entries(flat) as [keyof ViewStyle, unknown][]) {
    if (value === undefined) continue;
    if (OUTER_LAYOUT_KEYS.has(key)) {
      (outerStyle as Record<string, unknown>)[key] = value;
    } else {
      (innerStyle as Record<string, unknown>)[key] = value;
    }
  }
  return { outerStyle, innerStyle };
}

export type EntranceBlockProps = {
  children: ReactNode;
  delay?: number;
  duration?: number;
  variant?: 'fade' | 'down';
  enabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Isolates Reanimated layout entrance animations on a style-free wrapper with
 * plain `View` buffers outside and inside so `opacity` and `transform` never
 * collide with animated or static styles.
 */
export function EntranceBlock({
  children,
  delay = 0,
  duration = 360,
  variant = 'down',
  enabled = true,
  style,
}: EntranceBlockProps) {
  const reduceMotion = useReducedMotion();

  const entering = useMemo(() => {
    if (!enabled || reduceMotion) return undefined;
    const builder = variant === 'fade' ? FadeIn.duration(duration) : FadeInDown.duration(duration);
    return delay > 0 ? builder.delay(delay) : builder;
  }, [delay, duration, enabled, reduceMotion, variant]);

  return (
    <View style={style}>
      <Animated.View entering={entering} collapsable={false}>
        <View collapsable={false}>{children}</View>
      </Animated.View>
    </View>
  );
}

export type TactileCardProps = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  /** Measures the card from its children in an unbounded scroll container. */
  fitContent?: boolean;
};

/**
 * Spring microinteraction wrapper. Separates outer layout `Pressable`, middle
 * `Animated.View` (owning exclusively `transform`), and inner visual `View`.
 */
export function TactileCard({
  children,
  style,
  scaleTo = states.pressedScale,
  fitContent = false,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: TactileCardProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const { outerStyle, innerStyle } = useMemo(() => splitCardStyles(style), [style]);
  const fill = fitContent ? undefined : { flexGrow: 1 };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Pressable
      disabled={disabled}
      onPressIn={(event) => {
        if (!reduceMotion) scale.set(withSpring(scaleTo, motion.spring));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduceMotion) scale.set(withSpring(1, motion.spring));
        onPressOut?.(event);
      }}
      style={outerStyle}
      {...rest}>
      <Animated.View collapsable={false} style={[fill, animatedStyle]}>
        <View style={[fill, innerStyle]}>{children}</View>
      </Animated.View>
    </Pressable>
  );
}

export type PerfumeStudioFrameProps = {
  imageKey?: string | null;
  height: number;
  width?: number | '100%';
  padding?: number;
  radius?: number;
  family?: OlfactoryFamilyKey;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Displays a local JPG perfume bottle inside a proportional studio frame using
 * `contentFit="contain"` so caps, bases and aspect ratios are never cropped or distorted.
 */
export function PerfumeStudioFrame({
  imageKey,
  height,
  width = '100%',
  padding = spacing.sm + 2,
  radius = radii.lg,
  family,
  accessibilityLabel,
  style,
}: PerfumeStudioFrameProps) {
  const source = resolvePerfumeImage(imageKey);
  const reduceMotion = useReducedMotion();

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          borderCurve: 'continuous',
          backgroundColor: colors.surfaceRaised,
          borderWidth: 1,
          borderColor: family ? familyAccents[family].soft : colors.border,
          padding,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        style,
      ]}>
      {source ? (
        <Image
          source={source}
          accessibilityLabel={accessibilityLabel}
          contentFit="contain"
          transition={reduceMotion ? 0 : 200}
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <ScentDiffusion size={Math.min(height * 0.78, 96)} variant="emblem" />
      )}
    </View>
  );
}

export type ShimmerBlockProps = {
  height: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/** Warm Amber Muse skeleton block keeping animated opacity on an isolated inner node. */
export function ShimmerBlock({
  height,
  width = '100%',
  radius = radii.md,
  style,
}: ShimmerBlockProps) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0.55);

  const flatStyle = useMemo(() => flattenViewStyle(style), [style]);
  const fillBg = flatStyle.backgroundColor ?? colors.border;
  const containerExtraStyle = useMemo(() => {
    const clone = { ...flatStyle };
    delete clone.backgroundColor;
    return clone;
  }, [flatStyle]);

  useEffect(() => {
    if (reduceMotion) {
      pulse.set(0.65);
      return;
    }
    pulse.set(
      withRepeat(
        withTiming(0.92, { duration: 950, easing: Easing.inOut(Easing.quad) }),
        -1,
        true,
      ),
    );
  }, [pulse, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: pulse.get(),
  }));

  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          borderCurve: 'continuous',
          overflow: 'hidden',
        },
        containerExtraStyle,
      ]}>
      <Animated.View
        collapsable={false}
        style={[
          {
            flex: 1,
            borderRadius: radius,
            backgroundColor: fillBg,
          },
          animatedStyle,
        ]}
      />
    </View>
  );
}

export function FamilyBadge({
  family,
  compact = false,
}: {
  family: OlfactoryFamilyKey;
  compact?: boolean;
}) {
  const accent = familyAccents[family];
  const Icon = OLFACTORY_FAMILY_META[family].icon;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: spacing.xs + 1,
        backgroundColor: accent.soft,
        borderRadius: radii.pill,
        paddingHorizontal: compact ? spacing.sm + 1 : spacing.md - 2,
        paddingVertical: compact ? 3 : 5,
      }}>
      <Icon size={compact ? 11 : 13} color={accent.strong} strokeWidth={2.1} />
      <AuraText
        variant="caption"
        style={{
          fontFamily: fontFamily.sansSemiBold,
          fontSize: compact ? 11 : 12,
          lineHeight: compact ? 14 : 16,
          color: accent.strong,
        }}>
        {accent.label}
      </AuraText>
    </View>
  );
}

export function GenderTag({
  gender,
  editorial = false,
}: {
  gender: FragranceGenderInput | string;
  editorial?: boolean;
}) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderRadius: radii.pill,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.sm + 2,
        paddingVertical: 3,
      }}>
      <AuraText
        variant="caption"
        tone="secondary"
        style={{
          fontFamily: fontFamily.sansMedium,
          fontSize: 11,
          lineHeight: 14,
        }}>
        {formatGenderLabel(gender, editorial ? 'editorial' : 'catalog')}
      </AuraText>
    </View>
  );
}

export type RoleDashboardHeaderProps = {
  eyebrow: string;
  greetingName: string;
  onOpenProfile: () => void;
};

/**
 * Shared brand & profile header inspired by Banco Pichincha's clean mobile
 * utility bar reinterpreted in Amber Muse typography.
 */
export function RoleDashboardHeader({
  eyebrow,
  greetingName,
  onOpenProfile,
}: RoleDashboardHeaderProps) {
  const initial = greetingName.trim().charAt(0).toUpperCase() || 'A';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
      }}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 }}>
          <AuraText
            style={{
              fontFamily: fontFamily.serifSemiBold,
              fontSize: 18,
              lineHeight: 22,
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
          <AuraText
            variant="overline"
            tone="accent"
            style={{ fontSize: 10, letterSpacing: 1.8 }}>
            {eyebrow}
          </AuraText>
        </View>

        <AuraText
          accessibilityRole="header"
          numberOfLines={1}
          style={{
            fontFamily: fontFamily.serifSemiBold,
            fontSize: 29,
            lineHeight: 33,
            letterSpacing: -0.5,
            color: colors.textPrimary,
            marginTop: spacing.xxs + 1,
          }}>
          Hola,{' '}
          <AuraText
            style={{
              fontFamily: fontFamily.serifItalic,
              fontSize: 29,
              lineHeight: 33,
              color: colors.accent,
            }}>
            {greetingName}
          </AuraText>
        </AuraText>
      </View>

      <TactileCard
        accessibilityRole="button"
        accessibilityLabel="Abrir mi perfil"
        hitSlop={states.hitSlop}
        onPress={onOpenProfile}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xs + 2,
          height: states.minTouchTarget,
          paddingLeft: spacing.xs + 2,
          paddingRight: spacing.md,
          borderRadius: radii.pill,
          backgroundColor: colors.surfaceRaised,
          borderWidth: 1,
          borderColor: colors.borderStrong,
        }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: radii.pill,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <AuraText
            style={{
              fontFamily: fontFamily.serifSemiBold,
              fontSize: 16,
              lineHeight: 20,
              color: colors.textOnInverse,
            }}>
            {initial}
          </AuraText>
        </View>
        <UserRound size={16} color={colors.primary} strokeWidth={2} />
      </TactileCard>
    </View>
  );
}
