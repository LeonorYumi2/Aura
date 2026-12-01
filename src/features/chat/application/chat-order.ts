import type { Conversation, Message } from '../domain/chat';

const compareText = (left: string, right: string) => (left === right ? 0 : left < right ? -1 : 1);

// Date.parse only retains milliseconds, while the backend may return microseconds.
function compareTime(left: string, right: string) {
  const milliseconds = Date.parse(left) - Date.parse(right);
  if (milliseconds) return milliseconds;
  const fraction = (value: string) => (value.match(/\d{2}:\d{2}:\d{2}\.(\d+)/)?.[1] ?? '').padEnd(9, '0');
  return compareText(fraction(left), fraction(right));
}

export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(
    (left, right) => compareTime(left.sentAt, right.sentAt) || compareText(left.id, right.id),
  );
}

export function orderConversations(conversations: Conversation[]): Conversation[] {
  return [...conversations].sort(
    (left, right) => compareTime(right.updatedAt, left.updatedAt) || compareText(left.id, right.id),
  );
}
