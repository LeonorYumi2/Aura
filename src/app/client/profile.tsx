import { PendingScreen } from '@/shared/ui';

export default function ClientProfileRoute() {
  return (
    <PendingScreen
      eyebrow="Perfil"
      title="Tu perfil"
      description="Los datos de la cuenta se mostrarán cuando exista una sesión autenticada."
    />
  );
}
