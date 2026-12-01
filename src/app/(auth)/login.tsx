import { chatProvider } from '@/di/chat-provider';
import { LoginScreen } from '@/features/auth/presentation/login-screen';

export default function LoginRoute() {
  return <LoginScreen registrationAvailable={chatProvider !== 'appwrite'} />;
}
