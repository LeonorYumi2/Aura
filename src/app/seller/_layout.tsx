import { useChatUnread } from '@/features/chat/presentation/chat-unread-provider';
import { RoleTabsLayout, sellerTabs } from '@/shared/ui';

export default function SellerLayout() {
  const { total } = useChatUnread();
  const items = sellerTabs.map((item) => item.key === 'inquiries' ? { ...item, unreadCount: total } : item);
  return <RoleTabsLayout items={items} />;
}
