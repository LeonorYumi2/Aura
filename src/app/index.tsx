import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { PostLoginWelcome, PostLogoutFarewell } from '@/features/auth/presentation/post-login-welcome';
import { useSession } from '@/features/auth/presentation/session-provider';
import { WelcomeScreen } from '@/features/auth/presentation/welcome-screen';
import { colors } from '@/shared/theme';

export default function IndexRoute() {
  const { state, loginWelcome, finishLoginWelcome, logoutFarewell, finishLogoutFarewell } = useSession();
  if (state.status === 'loading') return null;
  if (state.status === 'authenticated') {
    if (loginWelcome?.status === 'pending') return null;
    if (loginWelcome?.status === 'ready' && loginWelcome.userId === state.user.id) {
      return <PostLoginWelcome user={state.user} onComplete={finishLoginWelcome} />;
    }
    return <Redirect href={state.user.role === 'seller' ? '/seller/dashboard' : '/client/home'} />;
  }
  if (state.status === 'guest' && logoutFarewell) {
    if (logoutFarewell.status === 'complete') return <Redirect href="/login" />;
    if (logoutFarewell.status === 'ready') {
      return <PostLogoutFarewell user={logoutFarewell.user} onComplete={finishLogoutFarewell} />;
    }
    return <View style={{ flex: 1, backgroundColor: colors.surfaceInverse }} />;
  }
  return <WelcomeScreen />;
}
