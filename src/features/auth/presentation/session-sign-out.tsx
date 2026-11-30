import { LogOut } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { colors, spacing } from '@/shared/theme';
import { AuraText, Button } from '@/shared/ui';

import { authErrorMessage } from './auth-error-message';
import { useSession } from './session-provider';

export function SessionSignOut({ onRetry }: { onRetry?: () => void }) {
  const { signOut } = useSession();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  async function submit() {
    if (sending.current) return;
    sending.current = true;
    setError('');
    setBusy(true);
    try {
      await signOut();
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: spacing.md }}>
      {onRetry ? <Button label="Reintentar" fullWidth disabled={busy} onPress={onRetry} /> : null}
      <Button
        label="Cerrar sesión"
        variant={onRetry ? 'outline' : 'primary'}
        icon={onRetry ? undefined : LogOut}
        fullWidth
        loading={busy}
        onPress={submit}
      />
      {error ? (
        <AuraText variant="caption" accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </AuraText>
      ) : null}
    </View>
  );
}
