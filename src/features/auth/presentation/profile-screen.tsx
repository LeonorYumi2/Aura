import { Mail } from 'lucide-react-native';
import { View } from 'react-native';

import { colors, radii, spacing } from '@/shared/theme';
import { AuraText, Screen, Surface } from '@/shared/ui';

import { SessionSignOut } from './session-sign-out';
import { useSession } from './session-provider';

export function ProfileScreen() {
  const { state } = useSession();
  if (state.status !== 'authenticated') return null;

  const { user } = state;
  const role = user.role === 'seller' ? 'Vendedor' : 'Cliente';
  const name = user.displayName.trim();
  const words = name.split(/\s+/);
  const firstInitial = Array.from(words[0] || user.email || 'A')[0];
  const lastInitial = words.length > 1 ? Array.from(words[words.length - 1])[0] : '';

  return (
    <Screen scroll withTabBar>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, marginTop: spacing.xl }}>
        <View style={{ flex: 1, gap: spacing.sm }}>
          <AuraText variant="overline" tone="accent">Perfil</AuraText>
          <AuraText variant="headline" accessibilityRole="header">Tu cuenta</AuraText>
        </View>
        <SessionSignOut />
      </View>

      <Surface tone="base" style={{ marginTop: spacing.xl, gap: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: 60,
              height: 60,
              borderRadius: radii.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.highlightSoft,
            }}>
            <AuraText variant="title" style={{ color: colors.textOnAccent }}>
              {(firstInitial + lastInitial).toLocaleUpperCase('es')}
            </AuraText>
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AuraText variant="title">{name || 'Cuenta de Aura'}</AuraText>
            <AuraText variant="caption" tone="secondary">{role}</AuraText>
          </View>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingTop: spacing.lg,
            borderTopWidth: 1,
            borderColor: colors.border,
          }}>
          <Mail size={20} color={colors.accent} />
          <AuraText tone="secondary" style={{ flex: 1 }} selectable>{user.email}</AuraText>
        </View>
      </Surface>
    </Screen>
  );
}
