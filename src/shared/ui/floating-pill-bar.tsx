import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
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
const PILL_BAR_WIDTH = '82%';
const PILL_BAR_MAX_WIDTH = 600;
const TAB_LAYOUT = LinearTransition.springify().damping(motion.spring.damping);
const LABEL_ENTER = FadeIn.duration(motion.base);
const LABEL_EXIT = FadeOut.duration(motion.fast);

export type PillBarItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  accessibilityLabel?: string;
  unreadCount?: number;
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
  const { bottom, left, right } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const stackLabel = width - left - right < 375 * Math.max(1, Math.min(fontScale, 1.3));

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left,
        right,
        bottom: Math.max(bottom, PILL_BAR_GAP) + PILL_BAR_GAP,
      }}>
      <View
        accessibilityRole="tablist"
        style={[
          {
            width: PILL_BAR_WIDTH,
            maxWidth: PILL_BAR_MAX_WIDTH,
            alignSelf: 'center',
            height: PILL_BAR_HEIGHT,
            borderRadius: radii.pill,
            backgroundColor: palette.wine,
            flexDirection: 'row',
            alignItems: 'center',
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
            stackLabel={stackLabel}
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
  stackLabel: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

const INACTIVE_ICON = 'rgba(250, 244, 237, 0.62)';

function PillBarTab({ item, focused, stackLabel, onPress, onLongPress }: PillBarTabProps) {
  const progress = useSharedValue(focused ? 1 : 0);
  const Icon = item.icon;
  const unread = item.unreadCount ?? 0;
  const label = item.accessibilityLabel ?? item.label;

  useEffect(() => {
    progress.set(withTiming(focused ? 1 : 0, { duration: motion.base }));
  }, [focused, progress]);

  const pillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.get(),
      [0, 1],
      ['rgba(235, 193, 169, 0)', palette.nectar],
    ),
  }));

  return (
    <Animated.View
      layout={TAB_LAYOUT}
      style={{ flexBasis: 0, flexGrow: focused ? 2 : 1, minWidth: states.minTouchTarget }}>
      <Pressable
        accessibilityRole="tab"
        accessibilityLabel={unread > 0 ? `${label}, ${unread} sin leer` : label}
        accessibilityState={{ selected: focused }}
        hitSlop={states.hitSlop / 2}
        onPress={onPress}
        onLongPress={onLongPress}>
        <Animated.View
          style={[
            {
              height: PILL_BAR_HEIGHT - spacing.lg,
              borderRadius: radii.pill,
              flexDirection: stackLabel ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: stackLabel ? spacing.xxs : focused ? spacing.sm : spacing.xs,
              gap: stackLabel ? spacing.xxs : spacing.xs,
            },
            pillStyle,
          ]}>
          <View style={{ width: 20, height: 20 }}>
            <Icon
              size={20}
              strokeWidth={focused ? 2.2 : 1.8}
              color={focused ? colors.textOnAccent : INACTIVE_ICON}
            />
            {unread > 0 ? (
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: -8,
                  right: -5,
                  minWidth: 16,
                  height: 16,
                  paddingHorizontal: 3,
                  borderRadius: radii.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: palette.nectar,
                  borderColor: palette.wine,
                  borderWidth: 1,
                }}>
                <Text allowFontScaling={false} style={{ ...typography.label, fontSize: 9, lineHeight: 12, color: colors.textOnAccent }}>
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            ) : null}
          </View>
          {focused ? (
            <Animated.View entering={LABEL_ENTER} exiting={LABEL_EXIT} style={{ flexShrink: 1, maxWidth: '100%' }}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit={stackLabel}
                minimumFontScale={0.85}
                maxFontSizeMultiplier={1.3}
                style={[typography.label, { color: colors.textOnAccent }]}>
                {item.label}
              </Text>
            </Animated.View>
          ) : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
