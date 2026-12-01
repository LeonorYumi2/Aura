import { createChatActivityUseCases } from '@/features/chat/application/chat-activity-use-cases';
import { createChatUseCases } from '@/features/chat/application/chat-use-cases';
import { AppwriteChatActivityRepository } from '@/features/chat/data/appwrite-chat-activity-repository';
import { AppwriteChatRepository } from '@/features/chat/data/appwrite-chat-repository';
import { SupabaseChatRepository } from '@/features/chat/data/supabase-chat-repository';

import { chatProvider } from './chat-provider';

const supabase = new SupabaseChatRepository();
const messaging = chatProvider === 'appwrite' ? new AppwriteChatRepository() : supabase;
const activity = chatProvider === 'appwrite' ? new AppwriteChatActivityRepository() : supabase;

export const chatUseCases = createChatUseCases(messaging);
export const chatActivityUseCases = createChatActivityUseCases(activity);
