import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  interpolateColor,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, motion, palette, radii, shadows, spacing, states, typography } from '@/shared/theme';

export const PILL_BAR_HEIGHT = 68;
const PILL_BAR_GAP = spacing.md;
const PILL_BAR_SIDE_MARGIN = spacing.xl;

export type PillBarItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  accessibilityLabel?: string;
};

export type FloatingPillBarProps = {
  items: readonly PillBarItem[];
  activeKey: string;
  onSelect: (key: string) => void;
  onLongSelect?: (key: string) => void;
};

/**
 * Bottom space a screen must reserve so its content never sits under the bar.
 * Includes the Android/iOS bottom safe area.
 */
export function usePillBarInset() {
  const { bottom } = useSafeAreaInsets();
  return PILL_BAR_HEIGHT + Math.max(bottom, PILL_BAR_GAP) + PILL_BAR_GAP + spacing.lg;
}

/** Floating Wine capsule navigation. Router-agnostic: feed it items and state. */
export function FloatingPillBar({ items, activeKey, onSelect, onLongSelect }: FloatingPillBarProps) {
  const { bottom } = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: PILL_BAR_SIDE_MARGIN,
        right: PILL_BAR_SIDE_MARGIN,
        bottom: Math.max(bottom, PILL_BAR_GAP) + PILL_BAR_GAP,
      }}>
      <View
        accessibilityRole="tablist"
        style={[
          {
            height: PILL_BAR_HEIGHT,
            borderRadius: radii.pill,
            backgroundColor: palette.wine,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.sm,
            borderCurve: 'continuous',
          },
          shadows.floating,
        ]}>
        {items.map((item) => (
          <PillBarTab
            key={item.key}
            item={item}
            focused={item.key === activeKey}
            onPress={() => onSelect(item.key)}
            onLongPress={onLongSelect ? () => onLongSelect(item.key) : undefined}
          />
        ))}
      </View>
    </View>
  );
}

type PillBarTabProps = {
  item: PillBarItem;
  focused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

const INACTIVE_ICON = 'rgba(250, 244, 237, 0.62)';

function PillBarTab({ item, focused, onPress, onLongPress }: PillBarTabProps) {
  const progress = useSharedValue(focused ? 1 : 0);
  const Icon = item.icon;

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: motion.base });
  }, [focused, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ['rgba(235, 193, 169, 0)', palette.nectar],
    ),
  }));

  return (
    <Animated.View layout={LinearTransition.springify().damping(motion.spring.damping)}>
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={item.accessibilityLabel ?? item.label}
        accessibilityState={{ selected: focused }}
        hitSlop={states.hitSlop / 2}
        onPress={onPress}
        onLongPress={onLongPress}>
        <Animated.View
          style={[
            {
              height: PILL_BAR_HEIGHT - spacing.lg,
              minWidth: PILL_BAR_HEIGHT - spacing.lg,
              borderRadius: radii.pill,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: focused ? spacing.lg : spacing.md,
              gap: spacing.sm,
            },
            pillStyle,
          ]}>
          <Icon
            size={20}
            strokeWidth={focused ? 2.2 : 1.8}
            color={focused ? colors.textOnAccent : INACTIVE_ICON}
          />
          {focused ? (
            <Animated.Text
              entering={FadeIn.duration(motion.base)}
              exiting={FadeOut.duration(motion.fast)}
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={[typography.label, { color: colors.textOnAccent }]}>
              {item.label}
            </Animated.Text>
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
