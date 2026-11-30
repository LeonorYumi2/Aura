import { createAuthUseCases } from '@/features/auth/application/auth-use-cases';
import { SupabaseAuthRepository } from '@/features/auth/data/supabase-auth-repository';

export const authUseCases = createAuthUseCases(new SupabaseAuthRepository());
