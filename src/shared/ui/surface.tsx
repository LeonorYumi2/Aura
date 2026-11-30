import { View, type ViewProps } from 'react-native';

import { colors, familyAccents, type OlfactoryFamilyKey, radii, shadows, spacing } from '@/shared/theme';

const tones = {
  base: colors.surface,
  raised: colors.surfaceRaised,
  inverse: colors.surfaceInverse,
  accent: colors.highlightSoft,
} as const;

export type SurfaceProps = ViewProps & {
  tone?: keyof typeof tones;
  /** Tints the surface with an olfactory family accent instead of `tone`. */
  family?: OlfactoryFamilyKey;
  radius?: keyof typeof radii;
  padding?: keyof typeof spacing;
  elevated?: boolean;
  className?: string;
};

/** Generic container for cards, panels and grouped content. */
export function Surface({
  tone = 'raised',
  family,
  radius = 'lg',
  padding = 'xl',
  elevated = false,
  style,
  ...rest
}: SurfaceProps) {
  return (
    <View
      style={[
        {
          backgroundColor: family ? familyAccents[family].soft : tones[tone],
          borderRadius: radii[radius],
          padding: spacing[padding],
          borderCurve: 'continuous',
        },
        elevated && shadows.soft,
        style,
      ]}
      {...rest}
    />
  );
}
