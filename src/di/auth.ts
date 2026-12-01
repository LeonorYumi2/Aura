import { createAuthUseCases } from '@/features/auth/application/auth-use-cases';
import { SupabaseAuthRepository } from '@/features/auth/data/supabase-auth-repository';
import { withAppwriteChatSession } from '@/features/auth/data/with-appwrite-chat-session';

import { chatProvider } from './chat-provider';

const supabaseAuth = createAuthUseCases(new SupabaseAuthRepository());

export const authUseCases = chatProvider === 'appwrite'
  ? withAppwriteChatSession(supabaseAuth)
  : supabaseAuth;
