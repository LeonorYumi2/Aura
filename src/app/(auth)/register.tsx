import { chatProvider } from '@/di/chat-provider';
import { AuthFormScreen } from '@/features/auth/presentation/auth-form-screen';
import { RegistrationUnavailableScreen } from '@/features/auth/presentation/registration-access-notice';

export default function RegisterRoute() {
  if (chatProvider === 'appwrite') return <RegistrationUnavailableScreen />;
  return <AuthFormScreen mode="register" />;
}
