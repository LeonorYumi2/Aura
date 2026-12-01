import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors, fontFamily, palette, radii } from '@/shared/theme';
import { AuraText } from '@/shared/ui';

import { extractInitials } from './chat-view-types';

/**
 * Editorial initials avatar in Amber Muse palette.
 * Deliberately omits online/presence indicators per scope rules.
 */
export function InitialsAvatar({
  name,
  size = 42,
  inverse = true,
}: {
  name: string;
  size?: number;
  inverse?: boolean;
}) {
  const initials = extractInitials(name);
  const fontSize = Math.round(size * 0.38);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radii.pill,
        backgroundColor: inverse ? colors.primary : colors.highlightSoft,
        borderWidth: 1.5,
        borderColor: inverse ? colors.highlightSoft : colors.borderStrong,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <AuraText
        style={{
          fontFamily: fontFamily.serifSemiBold,
          fontSize,
          lineHeight: Math.round(fontSize * 1.18),
          letterSpacing: 0.6,
          color: inverse ? colors.textOnInverse : colors.primary,
        }}>
        {initials}
      </AuraText>
    </View>
  );
}

/**
 * Animated SVG illustration for empty conversation states:
 * a miniature flacon surrounded by two gently floating dialogue notes.
 * Respects reduced motion and keeps animated transforms isolated on inner nodes.
 */
export function ChatEmptyIllustration({ size = 148 }: { size?: number }) {
  const reduceMotion = useReducedMotion();
  const float = useSharedValue(0.35);

  useEffect(() => {
    if (reduceMotion) {
      float.set(0.35);
      return;
    }
    float.set(
      withRepeat(
        withTiming(1, { duration: 4800, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [float, reduceMotion]);

  const leftBubbleStyle = useAnimatedStyle(() => {
    const v = float.get();
    return {
      transform: [{ translateY: -v * 5 }, { translateX: (0.5 - v) * 2.5 }],
    };
  });

  const rightBubbleStyle = useAnimatedStyle(() => {
    const v = float.get();
    return {
      transform: [{ translateY: (v - 0.5) * 6 }, { translateX: (v - 0.5) * 2.5 }],
    };
  });

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Base halo & miniature perfume bottle */}
      <Svg width={size} height={size} viewBox="0 0 180 180">
        <Defs>
          <RadialGradient id="chatEmptyGlow" cx="50%" cy="50%" rx="48%" ry="48%">
            <Stop offset="0%" stopColor={palette.nectar} stopOpacity={0.7} />
            <Stop offset="65%" stopColor={palette.copper} stopOpacity={0.18} />
            <Stop offset="100%" stopColor={palette.canvas} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="chatEmptyElixir" x1="20%" y1="0%" x2="80%" y2="100%">
            <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.9} />
            <Stop offset="55%" stopColor={palette.muse} stopOpacity={0.95} />
            <Stop offset="100%" stopColor={palette.wine} stopOpacity={1} />
          </LinearGradient>
        </Defs>

        <Circle cx={90} cy={92} r={82} fill="url(#chatEmptyGlow)" />
        <Ellipse cx={90} cy={149} rx={36} ry={6} fill={palette.wine} opacity={0.12} />

        {/* Sillage thread */}
        <Path
          d="M90 66 C76 46, 86 28, 106 24"
          fill="none"
          stroke={palette.copper}
          strokeOpacity={0.55}
          strokeWidth={1.5}
          strokeLinecap="round"
        />

        {/* Central crystal flacon */}
        <Rect
          x={65}
          y={76}
          width={50}
          height={66}
          rx={14}
          fill={colors.surfaceRaised}
          stroke={colors.borderStrong}
          strokeWidth={1.2}
        />
        <Path
          d="M71 96 C83 92, 97 98, 109 94 V132 C109 135, 106.5 137, 103 137 H77 C73.5 137, 71 135, 71 132 Z"
          fill="url(#chatEmptyElixir)"
        />
        <Rect x={82} y={67} width={16} height={9} rx={2.5} fill={palette.copper} />
        <Rect x={79} y={55} width={22} height={11} rx={4} fill={palette.wine} />
      </Svg>

      {/* Floating dialogue note — Nectar soft (received) */}
      <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
        <Animated.View collapsable={false} style={[{ width: size, height: size }, leftBubbleStyle]}>
          <Svg width={size} height={size} viewBox="0 0 180 180">
            <Rect
              x={16}
              y={42}
              width={58}
              height={36}
              rx={12}
              fill={palette.nectar}
              stroke={colors.surfaceRaised}
              strokeWidth={1.2}
            />
            <Line
              x1={27}
              y1={56}
              x2={61}
              y2={56}
              stroke={palette.wine}
              strokeOpacity={0.75}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <Line
              x1={27}
              y1={65}
              x2={49}
              y2={65}
              stroke={palette.muse}
              strokeOpacity={0.65}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </View>

      {/* Floating dialogue note — Wine (own) */}
      <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
        <Animated.View collapsable={false} style={[{ width: size, height: size }, rightBubbleStyle]}>
          <Svg width={size} height={size} viewBox="0 0 180 180">
            <Rect
              x={106}
              y={86}
              width={58}
              height={36}
              rx={12}
              fill={palette.wine}
            />
            <Line
              x1={118}
              y1={100}
              x2={152}
              y2={100}
              stroke={palette.nectar}
              strokeWidth={2}
              strokeLinecap="round"
            />
            <Line
              x1={118}
              y1={109}
              x2={141}
              y2={109}
              stroke={palette.canvas}
              strokeOpacity={0.7}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}
