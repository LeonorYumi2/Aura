import { Stack } from 'expo-router';

import { colors } from '@/shared/theme';

/** Authentication flow: no tab bar, smooth cross-fade continuity. */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'fade',
        animationDuration: 320,
      }}
    />
  );
}
