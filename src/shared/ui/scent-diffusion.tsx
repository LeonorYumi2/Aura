import { useEffect } from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { colors, palette } from '@/shared/theme';

export type ScentDiffusionProps = {
  size: number;
  variant?: 'hero' | 'emblem';
  style?: ViewStyle;
};

const BREATH_DURATION = 6400;
const DRIFT_DURATION = 5200;
// The glow needs the full width. Below the shadow (y=339), only its falloff
// remains, so trim the bottom while keeping headroom for the drifting plumes.
const HERO_VIEWBOX = '0 0 360 348';

/**
 * Protagonist perfumery artwork: a contemporary crystal flacon with amber-wine
 * elixir, brushed copper atomizer, unstoppered sculptural cap, and layered
 * silk sillage ribbons. Purely decorative — hidden from assistive technologies.
 */
export function ScentDiffusion({ size, variant, style }: ScentDiffusionProps) {
  const mode = variant ?? (size < 120 ? 'emblem' : 'hero');
  const reduceMotion = useReducedMotion();
  const breath = useSharedValue(0);
  const drift = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      breath.set(0.35);
      drift.set(0.35);
      return;
    }
    breath.set(
      withRepeat(
        withTiming(1, { duration: BREATH_DURATION, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
    drift.set(
      withRepeat(
        withTiming(1, { duration: DRIFT_DURATION, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [breath, drift, reduceMotion]);

  const ambientStyle = useAnimatedStyle(() => {
    const b = breath.get();
    return {
      opacity: 0.78 + b * 0.22,
      transform: [{ scale: 0.97 + b * 0.05 }],
    };
  });

  const plumePrimaryStyle = useAnimatedStyle(() => {
    const d = drift.get();
    return {
      opacity: 0.84 + d * 0.16,
      transform: [
        { translateY: -d * 5 },
        { translateX: (d - 0.5) * 4 },
        { scale: 0.98 + d * 0.04 },
      ],
    };
  });

  const plumeSecondaryStyle = useAnimatedStyle(() => {
    const b = breath.get();
    return {
      opacity: 0.76 + b * 0.2,
      transform: [
        { translateY: -b * 6 },
        { translateX: (0.5 - b) * 5 },
        { scale: 1 + b * 0.035 },
      ],
    };
  });

  const flaconStyle = useAnimatedStyle(() => {
    const b = breath.get();
    return {
      transform: [{ translateY: (0.5 - b) * 3 }],
    };
  });

  const capStyle = useAnimatedStyle(() => {
    const d = drift.get();
    return {
      transform: [{ translateY: -d * 4 }, { translateX: d * 2 }],
    };
  });

  if (mode === 'emblem') {
    return (
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[{ width: size, height: size }, style]}>
        <Animated.View style={[{ width: size, height: size }, flaconStyle]}>
          <Svg width={size} height={size} viewBox="0 0 120 120">
            <Defs>
              <RadialGradient id="emblemGlow" cx="54%" cy="42%" rx="48%" ry="48%">
                <Stop offset="0%" stopColor={palette.nectar} stopOpacity={0.75} />
                <Stop offset="100%" stopColor={palette.canvas} stopOpacity={0} />
              </RadialGradient>
              <LinearGradient id="emblemPlume" x1="0%" y1="100%" x2="80%" y2="0%">
                <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.55} />
                <Stop offset="60%" stopColor={palette.muse} stopOpacity={0.32} />
                <Stop offset="100%" stopColor={palette.nectar} stopOpacity={0.05} />
              </LinearGradient>
              <LinearGradient id="emblemElixir" x1="20%" y1="0%" x2="80%" y2="100%">
                <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.92} />
                <Stop offset="55%" stopColor={palette.muse} stopOpacity={0.95} />
                <Stop offset="100%" stopColor={palette.wine} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Circle cx={62} cy={54} r={52} fill="url(#emblemGlow)" />
            <Path
              d="M58 50 C44 36, 36 20, 56 12 C74 5, 96 18, 86 34 C78 46, 66 44, 62 50 Z"
              fill="url(#emblemPlume)"
            />
            <Rect
              x={38}
              y={54}
              width={44}
              height={50}
              rx={12}
              fill={colors.surfaceRaised}
              fillOpacity={0.9}
              stroke={colors.borderStrong}
              strokeWidth={1.2}
            />
            <Path
              d="M43 68 C52 65, 68 70, 77 67 V96 C77 98.5, 75 100, 72 100 H48 C45 100, 43 98.5, 43 96 Z"
              fill="url(#emblemElixir)"
            />
            <Rect x={53} y={47} width={14} height={7} rx={2} fill={palette.copper} />
            <G transform="rotate(14 78 36)">
              <Rect x={70} y={29} width={16} height={14} rx={4} fill={palette.wine} />
            </G>
          </Svg>
        </Animated.View>
      </View>
    );
  }

  const heroHeight = (size * 348) / 360;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: heroHeight }, style]}>
      {/* Layer 1: Warm ambient fragrance aura */}
      <Animated.View style={[{ position: 'absolute', width: size, height: heroHeight }, ambientStyle]}>
        <Svg width={size} height={heroHeight} viewBox={HERO_VIEWBOX}>
          <Defs>
            <RadialGradient id="auraWarm" cx="52%" cy="40%" rx="48%" ry="46%">
              <Stop offset="0%" stopColor={palette.nectar} stopOpacity={0.68} />
              <Stop offset="55%" stopColor={palette.copper} stopOpacity={0.22} />
              <Stop offset="100%" stopColor={palette.canvas} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="auraMuse" cx="42%" cy="58%" rx="38%" ry="36%">
              <Stop offset="0%" stopColor={palette.muse} stopOpacity={0.24} />
              <Stop offset="100%" stopColor={palette.canvas} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={188} cy={144} rx={168} ry={154} fill="url(#auraWarm)" />
          <Ellipse cx={150} cy={210} rx={132} ry={122} fill="url(#auraMuse)" />
        </Svg>
      </Animated.View>

      {/* Layer 2: Secondary deep velvet sillage veil */}
      <Animated.View
        style={[{ position: 'absolute', width: size, height: heroHeight }, plumeSecondaryStyle]}>
        <Svg width={size} height={heroHeight} viewBox={HERO_VIEWBOX}>
          <Defs>
            <LinearGradient id="plumeVelvet" x1="50%" y1="100%" x2="25%" y2="0%">
              <Stop offset="0%" stopColor={palette.wine} stopOpacity={0.34} />
              <Stop offset="52%" stopColor={palette.muse} stopOpacity={0.22} />
              <Stop offset="100%" stopColor={palette.nectar} stopOpacity={0.02} />
            </LinearGradient>
            <LinearGradient id="threadMuse" x1="50%" y1="100%" x2="20%" y2="0%">
              <Stop offset="0%" stopColor={palette.muse} stopOpacity={0.55} />
              <Stop offset="100%" stopColor={palette.nectar} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d="M182 156 C204 124, 266 112, 260 66 C254 26, 192 14, 142 34 C98 52, 78 96, 114 126 C138 146, 166 144, 176 156 Z"
            fill="url(#plumeVelvet)"
          />
          <Path
            d="M180 154 C210 124, 244 88, 212 50 C186 20, 130 30, 104 72"
            fill="none"
            stroke="url(#threadMuse)"
            strokeWidth={1.4}
            strokeLinecap="round"
          />
          <Circle cx={106} cy={92} r={3.2} fill={palette.muse} opacity={0.42} />
          <Circle cx={148} cy={32} r={2.4} fill={palette.copper} opacity={0.5} />
          <Circle cx={246} cy={98} r={2.2} fill={palette.wine} opacity={0.28} />
        </Svg>
      </Animated.View>

      {/* Layer 3: Primary luminous copper-nectar sillage ribbon */}
      <Animated.View
        style={[{ position: 'absolute', width: size, height: heroHeight }, plumePrimaryStyle]}>
        <Svg width={size} height={heroHeight} viewBox={HERO_VIEWBOX}>
          <Defs>
            <LinearGradient id="plumeSilk" x1="45%" y1="100%" x2="72%" y2="0%">
              <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.52} />
              <Stop offset="48%" stopColor={palette.muse} stopOpacity={0.28} />
              <Stop offset="100%" stopColor={palette.nectar} stopOpacity={0.06} />
            </LinearGradient>
            <LinearGradient id="threadCopper" x1="45%" y1="100%" x2="80%" y2="0%">
              <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.75} />
              <Stop offset="65%" stopColor={palette.muse} stopOpacity={0.35} />
              <Stop offset="100%" stopColor={palette.nectar} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d="M177 156 C158 124, 102 108, 110 62 C118 22, 182 8, 240 22 C288 34, 312 74, 284 110 C262 138, 210 132, 185 156 Z"
            fill="url(#plumeSilk)"
          />
          <Path
            d="M180 154 C152 116, 128 78, 168 42 C204 12, 266 22, 282 60"
            fill="none"
            stroke="url(#threadCopper)"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <Circle cx={136} cy={62} r={4.2} fill={palette.copper} opacity={0.62} />
          <Circle cx={214} cy={26} r={3} fill={colors.surfaceRaised} opacity={0.85} />
          <Circle cx={274} cy={56} r={3.6} fill={palette.nectar} opacity={0.78} />
          <Circle cx={168} cy={96} r={2.2} fill={colors.surfaceRaised} opacity={0.7} />
        </Svg>
      </Animated.View>

      {/* Layer 4: Architectural crystal flacon & amber-wine elixir */}
      <Animated.View style={[{ position: 'absolute', width: size, height: heroHeight }, flaconStyle]}>
        <Svg width={size} height={heroHeight} viewBox={HERO_VIEWBOX}>
          <Defs>
            <RadialGradient id="pedestalShadow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={palette.wine} stopOpacity={0.2} />
              <Stop offset="68%" stopColor={palette.wine} stopOpacity={0.06} />
              <Stop offset="100%" stopColor={palette.wine} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id="crystalGlass" x1="12%" y1="0%" x2="88%" y2="100%">
              <Stop offset="0%" stopColor={colors.surfaceRaised} stopOpacity={0.94} />
              <Stop offset="52%" stopColor={palette.nectar} stopOpacity={0.34} />
              <Stop offset="100%" stopColor={palette.muse} stopOpacity={0.22} />
            </LinearGradient>
            <LinearGradient id="elixirGrad" x1="30%" y1="0%" x2="70%" y2="100%">
              <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.9} />
              <Stop offset="46%" stopColor={palette.muse} stopOpacity={0.94} />
              <Stop offset="100%" stopColor={palette.wine} stopOpacity={0.98} />
            </LinearGradient>
            <LinearGradient id="copperMetal" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={palette.copper} stopOpacity={0.95} />
              <Stop offset="42%" stopColor={palette.nectar} stopOpacity={1} />
              <Stop offset="78%" stopColor={palette.copper} stopOpacity={0.96} />
              <Stop offset="100%" stopColor={palette.wine} stopOpacity={0.85} />
            </LinearGradient>
            <ClipPath id="elixirChamber">
              <Path d="M150 186 H210 C227 186, 239 198, 239 216 V288 C239 297, 232 303, 222 303 H138 C128 303, 121 297, 121 288 V216 C121 198, 133 186, 150 186 Z" />
            </ClipPath>
          </Defs>

          {/* Grounding shadow */}
          <Ellipse cx={180} cy={327} rx={84} ry={12} fill="url(#pedestalShadow)" />

          {/* Heavy crystal outer silhouette */}
          <Path
            d="M146 175 H214 C236 175, 251 191, 251 214 V297 C251 311, 240 321, 225 321 H135 C120 321, 109 311, 109 297 V214 C109 191, 124 175, 146 175 Z"
            fill="url(#crystalGlass)"
            stroke={colors.borderStrong}
            strokeWidth={1.2}
          />

          {/* Thick crystal base punt */}
          <Path
            d="M120 307 C148 299, 212 299, 240 307 C236 315, 228 318, 218 318 H142 C132 318, 124 315, 120 307 Z"
            fill={palette.nectar}
            opacity={0.42}
          />

          {/* Inner fragrance elixir */}
          <G clipPath="url(#elixirChamber)">
            <Path
              d="M116 213 C148 204, 212 221, 244 210 V308 H116 Z"
              fill="url(#elixirGrad)"
            />
            <Ellipse cx={180} cy={212} rx={58} ry={5.5} fill={palette.nectar} opacity={0.5} />
            <Ellipse cx={180} cy={297} rx={44} ry={7.5} fill={palette.nectar} opacity={0.34} />
          </G>

          {/* Capillary dip stem inside glass */}
          <Path
            d="M180 175 C180 218, 184 258, 193 299"
            fill="none"
            stroke={colors.surfaceRaised}
            strokeOpacity={0.55}
            strokeWidth={1.6}
            strokeLinecap="round"
          />

          {/* Specular crystal highlights */}
          <Path
            d="M121 290 V215 C121 198, 133 185, 150 185"
            fill="none"
            stroke={colors.surfaceRaised}
            strokeOpacity={0.82}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
          <Path
            d="M241 218 V286"
            fill="none"
            stroke={palette.nectar}
            strokeOpacity={0.55}
            strokeWidth={1.6}
            strokeLinecap="round"
          />

          {/* Minimal atelier bottle plaque */}
          <Rect
            x={154}
            y={232}
            width={52}
            height={46}
            rx={7}
            fill={palette.canvas}
            fillOpacity={0.93}
            stroke={palette.nectar}
            strokeOpacity={0.75}
            strokeWidth={1}
          />
          <Path d="M180 243 L184 247 L180 251 L176 247 Z" fill={palette.copper} />
          <Line
            x1={166}
            y1={259}
            x2={194}
            y2={259}
            stroke={palette.wine}
            strokeOpacity={0.68}
            strokeWidth={1.3}
            strokeLinecap="round"
          />
          <Line
            x1={171}
            y1={266}
            x2={189}
            y2={266}
            stroke={palette.muse}
            strokeOpacity={0.55}
            strokeWidth={1.1}
            strokeLinecap="round"
          />

          {/* Brushed copper collar & atomizer nozzle */}
          <Rect x={161} y={161} width={38} height={15} rx={3.5} fill="url(#copperMetal)" />
          <Rect x={171} y={152} width={18} height={10} rx={2.5} fill="url(#copperMetal)" />
          <Circle cx={180} cy={157} r={1.6} fill={palette.wine} />
        </Svg>
      </Animated.View>

      {/* Layer 5: Unstoppered sculptural smoked-wine cap */}
      <Animated.View style={[{ position: 'absolute', width: size, height: heroHeight }, capStyle]}>
        <Svg width={size} height={heroHeight} viewBox={HERO_VIEWBOX}>
          <Defs>
            <LinearGradient id="wineCap" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={palette.muse} stopOpacity={0.95} />
              <Stop offset="32%" stopColor={palette.wine} stopOpacity={1} />
              <Stop offset="100%" stopColor={colors.textPrimary} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <G transform="rotate(15 232 126)">
            <Rect
              x={210}
              y={104}
              width={44}
              height={42}
              rx={10}
              fill="url(#wineCap)"
              stroke={palette.muse}
              strokeOpacity={0.45}
              strokeWidth={1}
            />
            <Line
              x1={217}
              y1={112}
              x2={217}
              y2={138}
              stroke={palette.nectar}
              strokeOpacity={0.45}
              strokeWidth={1.8}
              strokeLinecap="round"
            />
            <Rect
              x={214}
              y={142}
              width={36}
              height={3.5}
              rx={1.5}
              fill={palette.copper}
              opacity={0.85}
            />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}
