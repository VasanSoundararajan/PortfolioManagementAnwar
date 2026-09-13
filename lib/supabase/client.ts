import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser-safe Supabase client using Anon Key.
 * Automatically synchronizes auth tokens with browser cookies.
 */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

  return createBrowserClient(url, anonKey);
}

// Backward compatibility helper
export const getSupabaseClient = createClient;
