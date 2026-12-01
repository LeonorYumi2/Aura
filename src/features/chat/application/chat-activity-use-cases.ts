import type { ChatActivityRepository } from '../domain/chat-activity';

export function createChatActivityUseCases(repository: ChatActivityRepository) {
  return {
    listUnread: repository.listUnread.bind(repository),
    async markRead(userId: string, messageIds: readonly string[]) {
      if (messageIds.length > 0) await repository.markRead(userId, [...new Set(messageIds)]);
    },
    observeUnread: repository.observeUnread.bind(repository),
    openTyping: repository.openTyping.bind(repository),
  };
}
