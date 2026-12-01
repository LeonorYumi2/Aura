import '@/global.css';

import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { authUseCases } from '@/di/auth';
import { SessionProblemScreen } from '@/features/auth/presentation/session-problem-screen';
import { SessionProvider, useSession } from '@/features/auth/presentation/session-provider';
import { ChatUnreadProvider } from '@/features/chat/presentation/chat-unread-provider';
import { colors, useAuraFonts } from '@/shared/theme';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const [fontsLoaded, fontError] = useAuraFonts();
  const { state, initialized, logoutFarewell, clearLogoutFarewell } = useSession();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const ready = initialized && (fontsLoaded || fontError !== null);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  useEffect(() => {
    if (pathname === '/login' && logoutFarewell?.status === 'complete') {
      clearLogoutFarewell();
    }
  }, [pathname, logoutFarewell, clearLogoutFarewell]);

  if (!ready) return null;
  if (state.status === 'error') return <SessionProblemScreen message={state.message} />;

  const role = state.status === 'authenticated' ? state.user.role : null;
  const showingFarewell = logoutFarewell?.status === 'pending' || logoutFarewell?.status === 'ready';

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: reduceMotion ? 'none' : 'fade_from_bottom',
        }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={role === null && !showingFarewell}>
          <Stack.Screen
            name="(auth)"
            options={{ animation: reduceMotion ? 'none' : 'fade', animationDuration: 360 }}
          />
        </Stack.Protected>
        <Stack.Protected guard={role === 'client'}>
          <Stack.Screen name="client" />
        </Stack.Protected>
        <Stack.Protected guard={role === 'seller'}>
          <Stack.Screen name="seller" />
        </Stack.Protected>
        <Stack.Protected guard={role !== null}>
          <Stack.Screen
            name="chat/[conversationId]"
            options={{ animation: reduceMotion ? 'none' : 'slide_from_right' }}
          />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SessionProvider auth={authUseCases}>
      <ChatUnreadProvider>
        <RootNavigator />
      </ChatUnreadProvider>
    </SessionProvider>
  );
}
