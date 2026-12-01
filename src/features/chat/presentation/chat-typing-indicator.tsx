import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, radii, spacing } from '@/shared/theme';
import { AuraText } from '@/shared/ui';

export function ChatTypingIndicator({ padding }: { padding: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <View style={{ paddingHorizontal: padding, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', gap: spacing.xs }}>
          {[0, 1, 2].map((dot) => <TypingDot key={dot} delay={dot * 130} animated={!reduceMotion} />)}
        </View>
        <AuraText variant="caption" tone="secondary" accessibilityLiveRegion="polite">
          Escribiendo...
        </AuraText>
      </View>
    </View>
  );
}

function TypingDot({ delay, animated }: { delay: number; animated: boolean }) {
  const elevation = useSharedValue(0);

  useEffect(() => {
    if (!animated) return;
    elevation.set(withDelay(delay, withRepeat(withSequence(
      withTiming(1, { duration: 230 }),
      withTiming(0, { duration: 230 }),
      withDelay(290, withTiming(0, { duration: 0 })),
    ), -1)));
    return () => cancelAnimation(elevation);
  }, [animated, delay, elevation]);

  const motionStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + elevation.get() * 0.45,
    transform: [{ translateY: -2 * elevation.get() }],
  }));

  return (
    <Animated.View
      style={[
        { width: 5, height: 5, borderRadius: radii.pill, backgroundColor: colors.accent },
        animated && motionStyle,
      ]}
    />
  );
}
