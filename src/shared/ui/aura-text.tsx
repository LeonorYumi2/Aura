import { Text, type TextProps } from 'react-native';

import { colors, typography, type TypographyVariant } from '@/shared/theme';

const tones = {
  primary: colors.textPrimary,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  inverse: colors.textOnInverse,
  accent: colors.accent,
  brand: colors.primary,
} as const;

export type TextTone = keyof typeof tones;

export type AuraTextProps = TextProps & {
  variant?: TypographyVariant;
  tone?: TextTone;
  className?: string;
};

/** Typography primitive. Variants come from the Amber Muse type scale. */
export function AuraText({
  variant = 'body',
  tone = 'primary',
  style,
  ...rest
}: AuraTextProps) {
  const isOverline = variant === 'overline';
  return (
    <Text
      maxFontSizeMultiplier={1.6}
      {...rest}
      style={[
        typography[variant],
        { color: tones[tone] },
        isOverline && { textTransform: 'uppercase' },
        style,
      ]}
    />
  );
}
