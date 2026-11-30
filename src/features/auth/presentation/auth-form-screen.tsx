import { router } from 'expo-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, radii, spacing, states } from '@/shared/theme';
import { AuraText, Button, ScentDiffusion, TextField } from '@/shared/ui';

import { authErrorMessage } from './auth-error-message';
import { useSession } from './session-provider';

type Fields = { fullName: string; email: string; password: string };
type FieldErrors = Partial<Fields>;

export function AuthFormScreen({ mode }: { mode: 'login' | 'register' }) {
  const { state, signIn, registerClient } = useSession();
  const isRegistration = mode === 'register';
  const reduceMotion = useReducedMotion();
  const [fields, setFields] = useState<Fields>({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const busy = submitting || state.status === 'loading';
  const sending = useRef(false);
  const emailInput = useRef<TextInput>(null);
  const passwordInput = useRef<TextInput>(null);
  const PasswordIcon = passwordVisible ? EyeOff : Eye;

  const updateField = (field: keyof Fields, value: string) => {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError('');
    setConfirmationRequired(false);
  };

  async function submit() {
    if (sending.current || busy) return;

    const email = fields.email.trim();
    const fullName = fields.fullName.trim();
    const { password } = fields;
    const nextErrors: FieldErrors = {};
    if (isRegistration && !fullName) nextErrors.fullName = 'Introduce tu nombre completo.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Introduce un correo válido.';
    }
    if (!password) nextErrors.password = 'Introduce tu contraseña.';
    else if (isRegistration && password.length < 6) {
      nextErrors.password = 'Usa al menos 6 caracteres.';
    }
    setErrors(nextErrors);
    setFormError('');
    setConfirmationRequired(false);
    if (Object.keys(nextErrors).length) return;

    sending.current = true;
    setSubmitting(true);
    Keyboard.dismiss();
    try {
      if (isRegistration) {
        const result = await registerClient({ fullName, email, password });
        setConfirmationRequired(result === 'confirmation-required');
      } else {
        await signIn({ email, password });
      }
    } catch (error) {
      setFormError(authErrorMessage(error));
    } finally {
      sending.current = false;
      setSubmitting(false);
    }
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else if (isRegistration) router.replace('/login');
    else router.replace('/');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          contentInsetAdjustmentBehavior="never"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xl,
          }}>
          <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Volver"
              disabled={busy}
              onPress={goBack}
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

            <Animated.View
              entering={reduceMotion ? undefined : FadeInDown.duration(360)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg }}>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <AuraText variant="overline" tone="accent">
                  {isRegistration ? 'Cuenta de cliente' : 'Acceso a Aura'}
                </AuraText>
                <AuraText variant="headline" accessibilityRole="header">
                  {isRegistration ? 'Crea tu cuenta' : 'Te damos la bienvenida'}
                </AuraText>
              </View>
              <ScentDiffusion size={76} variant="emblem" />
            </Animated.View>
            <AuraText tone="secondary" style={{ marginTop: spacing.sm }}>
              {isRegistration
                ? 'Descubre familias olfativas y recibe asesoría para elegir tu próxima fragancia.'
                : 'Entra con tu correo y contraseña para continuar.'}
            </AuraText>

            <Animated.View
              entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(70)}
              style={{ gap: spacing.lg, marginTop: spacing.xl }}>
              {isRegistration ? (
                <TextField
                  label="Nombre completo"
                  icon={UserRound}
                  autoComplete="name"
                  autoCapitalize="words"
                  value={fields.fullName}
                  onChangeText={(value) => updateField('fullName', value)}
                  error={errors.fullName}
                  editable={!busy}
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => emailInput.current?.focus()}
                />
              ) : null}
              <TextField
                ref={emailInput}
                label="Correo electrónico"
                icon={Mail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                value={fields.email}
                onChangeText={(value) => updateField('email', value)}
                error={errors.email}
                editable={!busy}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => passwordInput.current?.focus()}
              />
              <TextField
                ref={passwordInput}
                label="Contraseña"
                icon={LockKeyhole}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete={isRegistration ? 'new-password' : 'current-password'}
                secureTextEntry={!passwordVisible}
                value={fields.password}
                onChangeText={(value) => updateField('password', value)}
                error={errors.password}
                editable={!busy}
                returnKeyType="go"
                submitBehavior="submit"
                onSubmitEditing={submit}
                trailingAccessory={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    disabled={busy}
                    onPress={() => setPasswordVisible((visible) => !visible)}
                    style={({ pressed }) => ({
                      width: states.minTouchTarget,
                      minHeight: states.minTouchTarget,
                      marginRight: -spacing.sm,
                      alignItems: 'center',
                      justifyContent: 'center',
                      opacity: pressed ? states.pressedOpacity : 1,
                    })}>
                    <PasswordIcon size={19} color={colors.textSecondary} />
                  </Pressable>
                }
              />
              {formError ? (
                <AuraText
                  variant="caption"
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={{ color: colors.danger }}>
                  {formError}
                </AuraText>
              ) : null}
              {confirmationRequired ? (
                <AuraText tone="secondary" accessibilityLiveRegion="polite">
                  Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.
                </AuraText>
              ) : null}
              <Button
                label={isRegistration ? 'Crear cuenta' : 'Iniciar sesión'}
                icon={ArrowRight}
                fullWidth
                loading={busy}
                onPress={submit}
              />
            </Animated.View>

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: spacing.sm,
                marginTop: spacing.md,
                borderTopWidth: 1,
                borderColor: colors.border,
              }}>
              <AuraText variant="caption" tone="secondary">
                {isRegistration ? '¿Ya tienes una cuenta?' : '¿Primera vez en Aura?'}
              </AuraText>
              <Pressable
                accessibilityRole="link"
                disabled={busy}
                onPress={() => {
                  if (isRegistration) router.dismissTo('/login');
                  else router.push('/register');
                }}
                style={{ minHeight: states.minTouchTarget, justifyContent: 'center' }}>
                <AuraText variant="label" tone="accent">
                  {isRegistration ? 'Inicia sesión' : 'Crea tu cuenta'}
                </AuraText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
