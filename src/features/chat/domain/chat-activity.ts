import type { RealtimeConnection, Unsubscribe } from './chat';

export type ConversationUnread = { conversationId: string; count: number };
export type TypingEvent = { senderId: string; isTyping: boolean };

export type TypingChannel = {
  publish(isTyping: boolean): void;
  close(): void;
};

export interface ChatActivityRepository {
  listUnread(signal?: AbortSignal): Promise<ConversationUnread[]>;
  markRead(userId: string, messageIds: readonly string[]): Promise<void>;
  observeUnread(
    userId: string,
    onChange: () => void,
    onConnection: (connection: RealtimeConnection) => void,
  ): Unsubscribe;
  openTyping(
    conversationId: string,
    userId: string,
    onTyping: (event: TypingEvent) => void,
    onConnection: (connection: RealtimeConnection) => void,
  ): TypingChannel;
}
