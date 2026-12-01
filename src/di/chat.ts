import { createChatUseCases } from '@/features/chat/application/chat-use-cases';
import { SupabaseChatRepository } from '@/features/chat/data/supabase-chat-repository';

export const chatUseCases = createChatUseCases(new SupabaseChatRepository());
