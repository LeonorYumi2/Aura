/**
 * Amber Muse — design tokens.
 *
 * Single source of truth for values consumed from JavaScript (icons, Reanimated,
 * native props). `src/global.css` mirrors the palette and font families as
 * Tailwind theme variables for `className` usage; keep both in sync.
 */

export const palette = {
  wine: '#502C42',
  muse: '#A65D70',
  copper: '#CC8064',
  nectar: '#EBC1A9',
  canvas: '#FAF4ED',
} as const;

/** Semantic roles. Components must use these instead of raw palette values. */
export const colors = {
  background: palette.canvas,
  surface: '#F4E8DE',
  surfaceRaised: '#FFFBF7',
  surfaceInverse: palette.wine,
  textPrimary: '#2E1A27',
  textSecondary: '#6E5262',
  textMuted: '#9A8290',
  textOnInverse: palette.canvas,
  textOnAccent: palette.wine,
  primary: palette.wine,
  accent: palette.muse,
  highlight: palette.copper,
  highlightSoft: palette.nectar,
  border: '#E4D3C6',
  borderStrong: '#C9AFA0',
  focus: palette.muse,
  danger: '#A63D40',
  success: '#586A43',
} as const;

export type OlfactoryFamilyKey = 'floral' | 'citrus' | 'woody' | 'amber';

export const familyAccents: Record<
  OlfactoryFamilyKey,
  { label: string; soft: string; strong: string }
> = {
  floral: { label: 'Floral', soft: '#EDD2DB', strong: '#984C69' },
  citrus: { label: 'Cítrica', soft: '#F6DFC0', strong: '#A56C2D' },
  woody: { label: 'Amaderada', soft: '#DBE1CB', strong: '#586A43' },
  amber: { label: 'Ambarada', soft: '#EBC7AE', strong: '#A15C3D' },
};

/** Loaded font family names (see `use-aura-fonts.ts`). */
export const fontFamily = {
  sans: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
  serif: 'CormorantGaramond_500Medium',
  serifSemiBold: 'CormorantGaramond_600SemiBold',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
} as const;

export const typography = {
  display: { fontFamily: fontFamily.serif, fontSize: 64, lineHeight: 64, letterSpacing: -1.5 },
  headline: { fontFamily: fontFamily.serifSemiBold, fontSize: 34, lineHeight: 38, letterSpacing: -0.5 },
  title: { fontFamily: fontFamily.sansSemiBold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: fontFamily.sans, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodyStrong: { fontFamily: fontFamily.sansMedium, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  label: { fontFamily: fontFamily.sansSemiBold, fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  caption: { fontFamily: fontFamily.sans, fontSize: 13, lineHeight: 18, letterSpacing: 0.1 },
  overline: { fontFamily: fontFamily.sansSemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 2.2 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** 4pt scale. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

/** Soft, tinted elevation — never pure black shadows. */
export const shadows = {
  none: {},
  soft: {
    shadowColor: palette.wine,
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  floating: {
    shadowColor: palette.wine,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
} as const;

/** Interactive state values shared by every pressable component. */
export const states = {
  pressedScale: 0.97,
  pressedOpacity: 0.88,
  disabledOpacity: 0.45,
  hitSlop: 8,
  minTouchTarget: 48,
} as const;

export const motion = {
  fast: 160,
  base: 240,
  slow: 420,
  spring: { damping: 18, stiffness: 220, mass: 0.9 },
} as const;
