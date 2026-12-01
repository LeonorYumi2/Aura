import { router } from 'expo-router';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontFamily, radii, spacing, states } from '@/shared/theme';
import { AuraText, Button, ScentDiffusion, Surface, TextField } from '@/shared/ui';

import { authErrorMessage } from './auth-error-message';
import { RegistrationAccessNotice } from './registration-access-notice';
import { useSession } from './session-provider';

type Fields = { fullName: string; email: string; password: string };
type FieldErrors = Partial<Fields>;

export function AuthFormScreen({
  mode,
  registrationAvailable = true,
}: {
  mode: 'login' | 'register';
  registrationAvailable?: boolean;
}) {
  const { state, signIn, registerClient } = useSession();
  const isRegistration = mode === 'register';
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();

  const [fields, setFields] = useState<Fields>({ fullName: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const busy = submitting || state.status === 'loading';
  const sending = useRef(false);
  const emailInput = useRef<TextInput>(null);
  const passwordInput = useRef<TextInput>(null);
  const PasswordIcon = passwordVisible ? EyeOff : Eye;

  // Responsive layout & type metrics across compact, standard and large screens
  const isShort = height < 720;
  const isLarge = height >= 850;
  const headerMargin = 18;
  const horizontalMargin = width >= 600 ? spacing.xl : headerMargin;
  const sectionGap = isShort ? 14 : isLarge ? 20 : 16;
  const fieldGap = isShort ? 14 : isLarge ? 18 : 16;
  const cardPadding = isShort ? spacing.lg : 20;
  const perfumeSize = isShort ? 86 : isLarge ? 108 : 96;
  const titleSize = isShort ? 28 : isLarge ? 36 : 32;
  const titleLineHeight = isShort ? 31 : isLarge ? 39 : 35;
  const bodySize = isShort ? 14 : isLarge ? 15.5 : 14.5;
  const bodyLineHeight = isShort ? 20 : isLarge ? 23 : 21;

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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
      {/* Subtle atmospheric wash in top-right canvas */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -height * 0.08,
          right: -width * 0.24,
          width: width * 0.82,
          height: height * 0.34,
          borderRadius: radii.pill,
          backgroundColor: colors.surface,
          opacity: 0.65,
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          contentInsetAdjustmentBehavior="never"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: horizontalMargin,
            paddingTop: spacing.xs + 2,
            paddingBottom: spacing.lg,
          }}>
          <View style={{ flex: 1, width: '100%' }}>
            {/* Block 1: Top bar with Back button and AURA brand mark */}
            <Animated.View
              entering={reduceMotion ? undefined : FadeIn.duration(320)}
              style={{ marginHorizontal: headerMargin - horizontalMargin }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Volver"
                  disabled={busy}
                  hitSlop={states.hitSlop}
                  onPress={goBack}
                  style={({ pressed }) => ({
                    width: states.minTouchTarget,
                    height: states.minTouchTarget,
                    borderRadius: radii.pill,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.surfaceRaised,
                    opacity: pressed ? states.pressedOpacity : 1,
                  })}>
                  <ArrowLeft size={20} color={colors.primary} />
                </Pressable>

                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View
                    style={{
                      width: 5,
                      height: 5,
                      backgroundColor: colors.highlight,
                      transform: [{ rotate: '45deg' }],
                    }}
                  />
                  <AuraText
                    style={{
                      fontFamily: fontFamily.serifSemiBold,
                      fontSize: isLarge ? 23 : 21,
                      lineHeight: 26,
                      letterSpacing: 6.5,
                      color: colors.primary,
                    }}>
                    AURA
                  </AuraText>
                </View>
              </View>
            </Animated.View>

            <View style={{ flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center' }}>
              {/* Optical top balance spacer (collapses when keyboard opens) */}
              <View
                style={{
                  flexGrow: keyboardVisible ? 0 : 0.7,
                  minHeight: isShort || keyboardVisible ? spacing.md : spacing.lg,
                }}
              />

              {/* Main balanced stack: Editorial Nectar Hero + Differentiated Form Surface */}
              <View style={{ gap: sectionGap }}>
                {/* Block 2: Soft Nectar editorial header with moderate animated perfume */}
                <Animated.View
                  entering={reduceMotion ? undefined : FadeInDown.duration(380).delay(40)}>
                  <View
                    style={{
                      borderRadius: radii.xl,
                      borderCurve: 'continuous',
                      overflow: 'hidden',
                      backgroundColor: colors.surface,
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                    }}>
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        bottom: 0,
                        left: 0,
                        backgroundColor: colors.highlightSoft,
                        opacity: 0.54,
                      }}
                    />
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        right: -spacing.lg,
                        top: -spacing.lg,
                        bottom: -spacing.lg,
                        width: perfumeSize + spacing.xxl + spacing.sm,
                        borderTopLeftRadius: radii.pill,
                        borderBottomLeftRadius: radii.pill,
                        backgroundColor: colors.surfaceRaised,
                        opacity: 0.56,
                      }}
                    />

                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: spacing.md,
                        paddingHorizontal: cardPadding,
                        paddingVertical: isShort ? spacing.md + 2 : spacing.lg + 2,
                      }}>
                      <View style={{ flex: 1, gap: spacing.xs + 2 }}>
                        <AuraText
                          variant="overline"
                          tone="brand"
                          style={{ fontSize: isLarge ? 11.5 : 10.5, letterSpacing: 2.1 }}>
                          {isRegistration ? 'Cuenta de cliente' : 'Acceso a Aura'}
                        </AuraText>

                        <AuraText
                          accessibilityRole="header"
                          style={{
                            fontFamily: fontFamily.serifSemiBold,
                            fontSize: titleSize,
                            lineHeight: titleLineHeight,
                            letterSpacing: -0.6,
                            color: colors.textPrimary,
                          }}>
                          {isRegistration ? 'Crea tu ' : 'Te damos la '}
                          <AuraText
                            style={{
                              fontFamily: fontFamily.serifItalic,
                              fontSize: titleSize,
                              lineHeight: titleLineHeight,
                              letterSpacing: -0.4,
                              color: colors.primary,
                            }}>
                            {isRegistration ? 'cuenta.' : 'bienvenida.'}
                          </AuraText>
                        </AuraText>

                        <AuraText
                          style={{
                            fontSize: bodySize,
                            lineHeight: bodyLineHeight,
                            color: colors.primary,
                            marginTop: spacing.xxs,
                          }}>
                          {isRegistration
                            ? 'Descubre familias olfativas y recibe asesoría para elegir tu próxima fragancia.'
                            : 'Entra con tu correo y contraseña para continuar.'}
                        </AuraText>
                      </View>

                      <View
                        style={{
                          width: perfumeSize,
                          height: perfumeSize,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <ScentDiffusion size={perfumeSize} variant="hero" />
                      </View>
                    </View>
                  </View>
                </Animated.View>

                {/* Block 3: Differentiated rounded form surface with subtle depth */}
                <Animated.View
                  entering={reduceMotion ? undefined : FadeInDown.duration(400).delay(100)}>
                  <Surface
                    tone="base"
                    radius="xl"
                    elevated
                    style={{
                      padding: cardPadding,
                      borderWidth: 1,
                      borderColor: colors.border,
                      gap: fieldGap,
                    }}>
                    {/* Grouped form fields (14–18dp separation) */}
                    <View style={{ gap: fieldGap }}>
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
                            accessibilityLabel={
                              passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'
                            }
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
                    </View>

                    {formError ? (
                      <View
                        style={{
                          borderRadius: radii.md,
                          borderWidth: 1,
                          borderColor: colors.danger,
                          backgroundColor: colors.surfaceRaised,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.sm + 2,
                        }}>
                        <AuraText
                          variant="caption"
                          accessibilityRole="alert"
                          accessibilityLiveRegion="polite"
                          style={{ color: colors.danger }}>
                          {formError}
                        </AuraText>
                      </View>
                    ) : null}

                    {confirmationRequired ? (
                      <View
                        style={{
                          borderRadius: radii.md,
                          borderWidth: 1,
                          borderColor: colors.borderStrong,
                          backgroundColor: colors.surfaceRaised,
                          paddingHorizontal: spacing.md,
                          paddingVertical: spacing.sm + 2,
                        }}>
                        <AuraText
                          variant="caption"
                          tone="secondary"
                          accessibilityLiveRegion="polite">
                          Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.
                        </AuraText>
                      </View>
                    ) : null}

                    {/* Grouped CTA button and alternative access link (14–18dp separation) */}
                    <View style={{ gap: isShort ? 12 : 16, marginTop: spacing.xxs }}>
                      <Button
                        label={isRegistration ? 'Crear cuenta' : 'Iniciar sesión'}
                        icon={ArrowRight}
                        fullWidth
                        loading={busy}
                        onPress={submit}
                      />

                      {registrationAvailable ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: spacing.xs + 2,
                            paddingTop: isShort ? 12 : 14,
                            borderTopWidth: 1,
                            borderColor: colors.border,
                          }}>
                          <AuraText
                            variant="caption"
                            tone="secondary"
                            style={{ fontSize: isLarge ? 14 : 13 }}>
                            {isRegistration ? '¿Ya tienes una cuenta?' : '¿Primera vez en Aura?'}
                          </AuraText>
                          <Pressable
                            accessibilityRole="link"
                            disabled={busy}
                            hitSlop={states.hitSlop}
                            onPress={() => {
                              if (isRegistration) router.dismissTo('/login');
                              else router.push('/register');
                            }}
                            style={({ pressed }) => ({
                              minHeight: 40,
                              justifyContent: 'center',
                              paddingHorizontal: spacing.xs,
                              opacity: pressed ? states.pressedOpacity : 1,
                            })}>
                            <AuraText
                              variant="label"
                              tone="accent"
                              style={{ fontSize: isLarge ? 14.5 : 14 }}>
                              {isRegistration ? 'Inicia sesión' : 'Crea tu cuenta'}
                            </AuraText>
                          </Pressable>
                        </View>
                      ) : (
                        <RegistrationAccessNotice compact />
                      )}
                    </View>
                  </Surface>
                </Animated.View>
              </View>

              {/* Optical bottom balance spacer (eliminates disproportionate empty bottom void) */}
              <View
                style={{
                  flexGrow: keyboardVisible ? 0 : 1,
                  minHeight: spacing.md,
                }}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
