import { Mail, UserRound } from 'lucide-react-native';
import { View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import { AuraText, Screen, Surface } from '@/shared/ui';

import { SessionSignOut } from './session-sign-out';
import { useSession } from './session-provider';

export function ProfileScreen() {
  const { state } = useSession();
  if (state.status !== 'authenticated') return null;
  const { user } = state;
  const role = user.role === 'seller' ? 'Vendedor' : 'Cliente';

  return (
    <Screen scroll withTabBar>
      <View style={{ gap: spacing.sm, marginTop: spacing.xl }}>
        <AuraText variant="overline" tone="accent">Perfil</AuraText>
        <AuraText variant="headline" accessibilityRole="header">Tu cuenta</AuraText>
      </View>
      <View style={{ gap: spacing.xl, marginTop: spacing.xl }}>
        <Surface tone="base">
          <View style={{ gap: spacing.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <UserRound size={22} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <AuraText variant="title">{user.displayName || 'Cuenta de Aura'}</AuraText>
                <AuraText variant="caption" tone="secondary">{role}</AuraText>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Mail size={20} color={colors.accent} />
              <AuraText tone="secondary" style={{ flex: 1 }} selectable>{user.email}</AuraText>
            </View>
          </View>
        </Surface>
        <SessionSignOut />
      </View>
    </Screen>
  );
}
