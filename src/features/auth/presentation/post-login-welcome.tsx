import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { colors, palette, spacing } from '@/shared/theme';
import { AuraText } from '@/shared/ui';

import type { AppUser } from '../domain/auth';

const TRANSITION_DURATION = 1500;
const FADE_DURATION = 260;
const TRAIL = 'M19 63 C14 55 32 45 53 42 C73 39 86 32 78 24 C74 20 67 20 62 22';
const MONOGRAM = 'M22 72 H31 L51 25 H55 L72 72 H80 V76 H58 V72 H64 L59 58 H42 L36 72 H45 V76 H22 Z M44 54 H58 L52 35 Z';

type TransitionProps = {
  user: Pick<AppUser, 'displayName' | 'role'>;
  onComplete: () => void;
};

export function PostLoginWelcome({ user, onComplete }: TransitionProps) {
  const name = user.displayName.trim();
  return (
    <SignatureTransition
      title={name ? `Hola, ${name}` : 'Te damos la bienvenida'}
      description={user.role === 'seller'
        ? 'Hoy es un gran día para conectar.'
        : 'Tu próxima esencia te espera.'}
      onComplete={onComplete}
    />
  );
}

export function PostLogoutFarewell({ user, onComplete }: TransitionProps) {
  const name = user.displayName.trim();
  return (
    <SignatureTransition
      title={name ? `¡Hasta pronto, ${name}!` : '¡Hasta pronto!'}
      description={user.role === 'seller'
        ? 'Gracias por compartir tu esencia con nosotros.'
        : 'Las mejores esencias siempre dejan huella.'}
      onComplete={onComplete}
    />
  );
}

function SignatureTransition({
  title,
  description,
  onComplete,
}: {
  title: string;
  description: string;
  onComplete: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const trail = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!reduceMotion) {
      opacity.set(withSequence(
        withTiming(1, { duration: FADE_DURATION }),
        withDelay(TRANSITION_DURATION - FADE_DURATION * 2, withTiming(0, { duration: FADE_DURATION })),
      ));
      trail.set(withTiming(1, { duration: TRANSITION_DURATION - FADE_DURATION }));
    }

    const timer = setTimeout(onComplete, TRANSITION_DURATION);
    return () => {
      clearTimeout(timer);
      cancelAnimation(opacity);
      cancelAnimation(trail);
    };
  }, [onComplete, opacity, reduceMotion, trail]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  const trailStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + trail.get() * 0.65,
    transform: [{ translateY: (1 - trail.get()) * 6 }, { scale: 0.94 + trail.get() * 0.06 }],
  }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surfaceInverse }}>
      <StatusBar style="light" />
      <Animated.View
        style={[
          { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
          fadeStyle,
        ]}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: 144, height: 144 }}>
          <Animated.View style={trailStyle}>
            <Svg width={144} height={144} viewBox="0 0 100 100">
              <Path d={TRAIL} fill="none" stroke={palette.copper} strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <View style={{ position: 'absolute', top: 0, left: 0 }}>
            <Svg width={144} height={144} viewBox="0 0 100 100">
              <Path d={MONOGRAM} fill={palette.nectar} fillRule="evenodd" />
            </Svg>
          </View>
        </View>
        <AuraText variant="headline" tone="inverse" accessibilityRole="header" style={{ textAlign: 'center' }}>
          {title}
        </AuraText>
        <AuraText tone="inverse" style={{ marginTop: spacing.sm, textAlign: 'center' }}>
          {description}
        </AuraText>
      </Animated.View>
    </SafeAreaView>
  );
}
