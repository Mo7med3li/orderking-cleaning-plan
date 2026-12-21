import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAuthToken } from "@/axios/api-client";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function isRealtimeConfigured() {
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      !supabaseUrl.includes("YOUR_PROJECT") &&
      supabaseAnonKey !== "your_anon_key",
  );
}

let client: SupabaseClient | null = null;

/**
 * Browser client for Supabase Realtime.
 * The access token is the admin's login token, so row level security lets the admin receive scan inserts.
 */
export function getRealtimeClient(): SupabaseClient | null {
  if (!isRealtimeConfigured() || !supabaseUrl || !supabaseAnonKey) return null;

  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        accessToken: async () => getAuthToken(),
      },
    });
  }

  return client;
}
