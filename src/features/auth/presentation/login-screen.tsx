import { AuthFormScreen } from './auth-form-screen';

export function LoginScreen({ registrationAvailable = true }: { registrationAvailable?: boolean }) {
  return <AuthFormScreen mode="login" registrationAvailable={registrationAvailable} />;
}
