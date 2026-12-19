import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Builds the browser client from the two public values (AD-3). Fails early with a clear message when unset. */
export function createBrowserClient(): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local.');
  }
  return createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
}
