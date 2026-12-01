import { createChatActivityUseCases } from '@/features/chat/application/chat-activity-use-cases';
import { createChatUseCases } from '@/features/chat/application/chat-use-cases';
import { SupabaseChatRepository } from '@/features/chat/data/supabase-chat-repository';

const repository = new SupabaseChatRepository();

export const chatUseCases = createChatUseCases(repository);
export const chatActivityUseCases = createChatActivityUseCases(repository);
