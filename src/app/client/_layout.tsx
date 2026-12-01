import { useChatUnread } from '@/features/chat/presentation/chat-unread-provider';
import { clientTabs, RoleTabsLayout } from '@/shared/ui';

export default function ClientLayout() {
  const { total } = useChatUnread();
  const items = clientTabs.map((item) => item.key === 'chats' ? { ...item, unreadCount: total } : item);
  return <RoleTabsLayout items={items} />;
}
