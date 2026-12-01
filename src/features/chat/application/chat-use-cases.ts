import { ChatError, type ChatRepository } from '../domain/chat';

function requireId(value: string) {
  const id = value.trim();
  if (!id) throw new ChatError('invalid-context', 'Faltan datos para abrir el chat.');
  return id;
}

function validateMessage(value: string) {
  const body = value.trim();
  const length = Array.from(body).length;
  if (length < 1 || length > 2000) {
    throw new ChatError('invalid-message', 'Escribe un mensaje de 1 a 2000 caracteres.');
  }
  return body;
}

export function createChatUseCases(repository: ChatRepository) {
  return {
    async openConversation(productId: string, clientId: string) {
      return repository.openForProduct(requireId(productId), requireId(clientId));
    },
    listConversations: (userId: string, signal?: AbortSignal) =>
      repository.listConversations(userId, signal),
    listMessages: (conversationId: string, signal?: AbortSignal) =>
      repository.listMessages(conversationId, signal),
    async sendMessage(conversationId: string, senderId: string, body: string) {
      return repository.send(requireId(conversationId), requireId(senderId), validateMessage(body));
    },
    subscribeToMessages: repository.subscribe.bind(repository),
    subscribeToConversations: repository.subscribeToConversations.bind(repository),
  };
}
