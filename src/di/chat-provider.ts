export const chatProvider = process.env.EXPO_PUBLIC_CHAT_PROVIDER === 'appwrite'
  ? 'appwrite'
  : 'supabase';
