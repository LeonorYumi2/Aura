import { PendingScreen } from '@/shared/ui';

/** Conversation lives outside the tab layouts, so the pill bar stays hidden. */
export default function ConversationRoute() {
  return (
    <PendingScreen
      withTabBar={false}
      eyebrow="Conversación"
      title="Chat del producto"
      description="La mensajería en tiempo real se implementará con Supabase Realtime en la fase de chat."
    />
  );
}
