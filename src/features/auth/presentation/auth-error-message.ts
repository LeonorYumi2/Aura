import { AuthError, type AuthErrorCode } from '../domain/auth';

const messages: Record<AuthErrorCode, string> = {
  configuration: 'El acceso no está configurado en esta versión de Aura.',
  'invalid-credentials': 'El correo o la contraseña son incorrectos.',
  'email-unconfirmed': 'Confirma tu correo antes de iniciar sesión.',
  'email-in-use': 'Ya existe una cuenta con ese correo. Puedes iniciar sesión.',
  'invalid-email': 'Introduce un correo válido.',
  'weak-password': 'La contraseña no cumple los requisitos de seguridad.',
  'rate-limit': 'Hubo demasiados intentos. Espera un momento y vuelve a intentarlo.',
  'profile-unavailable': 'No pudimos cargar tu perfil. Comprueba tu conexión e inténtalo de nuevo.',
  unavailable: 'No pudimos completar la solicitud. Comprueba tu conexión e inténtalo de nuevo.',
};

export function authErrorMessage(error: unknown) {
  return error instanceof AuthError ? messages[error.code] : messages.unavailable;
}
