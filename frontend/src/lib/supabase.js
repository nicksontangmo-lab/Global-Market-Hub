import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(supabaseUrl)
  && supabaseAnonKey
  && !/YOUR_|placeholder|missing-key/i.test(supabaseAnonKey)
);

export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://unconfigured.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'unconfigured-anon-key'
);

export function throwIfSupabaseError(error) {
  if (error) throw new Error(error.message || 'The Supabase request failed. Check your project URL, anon key, and row level security policies.');
}
