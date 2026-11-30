import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, type PressableProps, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, motion, radii, spacing, states } from '@/shared/theme';

import { AuraText } from './aura-text';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const variants = {
  primary: { background: colors.primary, foreground: colors.textOnInverse, border: colors.primary },
  accent: { background: colors.highlightSoft, foreground: colors.textOnAccent, border: colors.highlightSoft },
  outline: { background: 'transparent', foreground: colors.primary, border: colors.borderStrong },
} as const;

export type ButtonVariant = keyof typeof variants;

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  icon: Icon,
  loading = false,
  fullWidth = false,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const scale = useSharedValue(1);
  const tone = variants[variant];
  const isDisabled = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      hitSlop={states.hitSlop}
      onPressIn={(event) => {
        scale.set(withSpring(states.pressedScale, motion.spring));
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, motion.spring));
        onPressOut?.(event);
      }}
      style={[
        {
          minHeight: states.minTouchTarget + 8,
          borderRadius: radii.pill,
          borderWidth: 1,
          borderColor: tone.border,
          backgroundColor: tone.background,
          paddingLeft: spacing.xl,
          paddingRight: Icon ? spacing.sm : spacing.xl,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: isDisabled ? states.disabledOpacity : 1,
        },
        animatedStyle,
      ]}
      {...rest}>
      <View className="flex-1 flex-row items-center justify-between gap-4">
        <AuraText variant="label" style={{ color: tone.foreground, fontSize: 15 }}>
          {label}
        </AuraText>
        {loading ? (
          <ActivityIndicator color={tone.foreground} />
        ) : Icon ? (
          <View
            className="items-center justify-center rounded-full"
            style={{
              width: 40,
              height: 40,
              backgroundColor: variant === 'primary' ? colors.highlightSoft : colors.primary,
            }}>
            <Icon
              size={18}
              strokeWidth={2}
              color={variant === 'primary' ? colors.primary : colors.textOnInverse}
            />
          </View>
        ) : null}
      </View>
    </AnimatedPressable>
  );
}
