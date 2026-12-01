import { router } from 'expo-router';
import { ArrowLeft, LockKeyhole } from 'lucide-react-native';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fontFamily, radii, spacing } from '@/shared/theme';
import { AuraText, Button, Surface } from '@/shared/ui';

export function RegistrationAccessNotice({ compact = false }: { compact?: boolean }) {
  return (
    <View
      accessibilityRole="text"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: compact ? spacing.md : spacing.lg,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radii.lg,
        backgroundColor: colors.surface,
      }}>
      <View
        style={{
          width: 40,
          height: 40,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radii.pill,
          backgroundColor: colors.highlightSoft,
        }}>
        <LockKeyhole size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <AuraText variant="label" tone="brand">
          Cuenta previamente habilitada
        </AuraText>
        <AuraText variant="caption" tone="secondary">
          El registro público no está disponible en modo Appwrite.
        </AuraText>
      </View>
    </View>
  );
}

export function RegistrationUnavailableScreen() {
  return (
    <SafeAreaView style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', padding: spacing.lg }}>
        <Surface
          tone="base"
          radius="xl"
          elevated
          style={{ padding: spacing.xl, gap: spacing.lg, borderWidth: 1, borderColor: colors.border }}>
          <View style={{ gap: spacing.xs }}>
            <AuraText variant="overline" tone="accent">
              AURA · ACCESO PRIVADO
            </AuraText>
            <AuraText
              accessibilityRole="header"
              style={{
                fontFamily: fontFamily.serifSemiBold,
                fontSize: 32,
                lineHeight: 36,
                color: colors.textPrimary,
              }}>
              Registro no disponible
            </AuraText>
            <AuraText tone="secondary">
              Inicia sesión con una cuenta que ya haya sido habilitada para Aura.
            </AuraText>
          </View>
          <RegistrationAccessNotice />
          <Button
            label="Volver al inicio de sesión"
            variant="outline"
            icon={ArrowLeft}
            fullWidth
            onPress={() => router.replace('/login')}
          />
        </Surface>
      </View>
    </SafeAreaView>
  );
}
