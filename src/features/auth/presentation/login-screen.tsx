import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { colors, radii, spacing, states } from '@/shared/theme';
import { AuraText, ScentDiffusion, Screen, Surface } from '@/shared/ui';

/**
 * Prepared login route. Authentication is intentionally not implemented in
 * Phase 1: no simulated sessions or fake roles.
 */
export function LoginScreen() {
  const reduceMotion = useReducedMotion();
  const enterItem = (delayMs: number) =>
    reduceMotion ? undefined : FadeInDown.duration(440).delay(delayMs);

  return (
    <Screen>
      <Animated.View
        entering={reduceMotion ? undefined : FadeIn.duration(380)}
        className="flex-row items-center justify-between"
        style={{ marginTop: spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          hitSlop={states.hitSlop}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={({ pressed }) => ({
            width: states.minTouchTarget,
            height: states.minTouchTarget,
            borderRadius: radii.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.surface,
            opacity: pressed ? states.pressedOpacity : 1,
          })}>
          <ArrowLeft size={20} color={colors.primary} />
        </Pressable>
        <ScentDiffusion size={68} variant="emblem" />
      </Animated.View>

      <Animated.View entering={enterItem(80)} style={{ marginTop: spacing.xxl }}>
        <AuraText variant="overline" tone="accent">
          Acceso
        </AuraText>
      </Animated.View>

      <Animated.View entering={enterItem(150)} style={{ marginTop: spacing.sm }}>
        <AuraText variant="headline" accessibilityRole="header">
          Te damos la bienvenida a Aura
        </AuraText>
      </Animated.View>

      <Animated.View entering={enterItem(220)} style={{ marginTop: spacing.xl }}>
        <Surface tone="base">
          <AuraText tone="secondary">
            El inicio de sesión para clientes y vendedores se habilitará en la fase de
            autenticación.
          </AuraText>
        </Surface>
      </Animated.View>
    </Screen>
  );
}
