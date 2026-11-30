import { Redirect } from 'expo-router';

import { useSession } from '@/features/auth/presentation/session-provider';
import { WelcomeScreen } from '@/features/auth/presentation/welcome-screen';

export default function IndexRoute() {
  const { state } = useSession();
  if (state.status === 'loading') return null;
  if (state.status === 'authenticated') {
    return <Redirect href={state.user.role === 'seller' ? '/seller/dashboard' : '/client/home'} />;
  }
  return <WelcomeScreen />;
}
