import { LogOut } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, radii, spacing, states } from '@/shared/theme';
import { AuraText, Button, Surface } from '@/shared/ui';

import { authErrorMessage } from './auth-error-message';
import { useSession } from './session-provider';

export function SessionSignOut({ onRetry }: { onRetry?: () => void }) {
  const { signOut, signOutWithFarewell } = useSession();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  function dismiss() {
    if (sending.current) return;
    setVisible(false);
    setError('');
  }

  async function submit() {
    if (sending.current) return;
    sending.current = true;
    setError('');
    setBusy(true);
    try {
      await (onRetry ? signOut() : signOutWithFarewell());
      setVisible(false);
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  const errorMessage = error ? (
    <AuraText
      variant="caption"
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ color: colors.danger }}>
      {error}
    </AuraText>
  ) : null;

  if (onRetry) {
    return (
      <View style={{ gap: spacing.md }}>
        <Button label="Reintentar" fullWidth disabled={busy} onPress={onRetry} />
        <Button label="Cerrar sesión" variant="outline" fullWidth loading={busy} onPress={submit} />
        {errorMessage}
      </View>
    );
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerrar sesión"
        accessibilityHint="Abre la confirmación de cierre de sesión"
        onPress={() => setVisible(true)}
        style={({ pressed }) => ({
          width: states.minTouchTarget,
          height: states.minTouchTarget,
          borderRadius: radii.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          opacity: pressed ? states.pressedOpacity : 1,
        })}>
        <LogOut size={20} color={colors.primary} />
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType={reduceMotion ? 'none' : 'fade'}
        onRequestClose={dismiss}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surfaceInverse, opacity: 0.46 }]} />
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: spacing.lg }}>
            <Surface
              accessibilityViewIsModal
              tone="raised"
              elevated
              style={{ alignSelf: 'center', width: '100%', maxWidth: 420, gap: spacing.md }}>
              <AuraText variant="headline" accessibilityRole="header" style={{ textAlign: 'center' }}>¿Cerrar sesión?</AuraText>
              <AuraText tone="secondary" style={{ textAlign: 'center' }}>
                Tendrás que iniciar sesión de nuevo para acceder a tu cuenta.
              </AuraText>
              {errorMessage}
              <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                <DialogAction label="Cerrar sesión" primary busy={busy} onPress={submit} />
                <DialogAction label="Cancelar" disabled={busy} onPress={dismiss} />
              </View>
            </Surface>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

function DialogAction({
  label,
  primary = false,
  busy = false,
  disabled = false,
  onPress,
}: {
  label: string;
  primary?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const inactive = busy || disabled;
  const foreground = primary ? colors.textOnInverse : colors.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      hitSlop={states.hitSlop}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: states.minTouchTarget + 8,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: primary ? colors.primary : colors.borderStrong,
        backgroundColor: primary ? colors.primary : 'transparent',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xl,
        opacity: inactive ? states.disabledOpacity : pressed ? states.pressedOpacity : 1,
      })}>
      <AuraText variant="label" style={{ color: foreground, fontSize: 15, textAlign: 'center' }}>
        {label}
      </AuraText>
      {busy ? <ActivityIndicator color={foreground} style={{ position: 'absolute', right: spacing.lg }} /> : null}
    </Pressable>
  );
}
