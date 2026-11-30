import { View } from 'react-native';

import { spacing } from '@/shared/theme';
import { AuraText, Screen } from '@/shared/ui';

import { SessionSignOut } from './session-sign-out';
import { useSession } from './session-provider';

export function SessionProblemScreen({ message }: { message: string }) {
  const { retry } = useSession();

  return (
    <Screen scroll>
      <View style={{ gap: spacing.lg, marginTop: spacing.xxl }}>
        <AuraText variant="headline" accessibilityRole="header">No pudimos abrir Aura</AuraText>
        <AuraText tone="secondary" accessibilityRole="alert">{message}</AuraText>
        <SessionSignOut onRetry={retry} />
      </View>
    </Screen>
  );
}
