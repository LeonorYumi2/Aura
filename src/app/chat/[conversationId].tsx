import { ConversationDetailScreen } from '@/features/chat/presentation';

/** Conversation lives outside the tab layouts, so the pill bar stays hidden. */
export default function ConversationRoute() {
  return <ConversationDetailScreen />;
}
