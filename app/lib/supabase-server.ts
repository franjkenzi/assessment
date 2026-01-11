import { createClient } from "@supabase/supabase-js";

/**
 * Creates a Supabase client with the service role key for server-side operations.
 * This client bypasses Row Level Security and should ONLY be used in server-side code.
 *
 * IMPORTANT: Never expose SUPABASE_SERVICE_ROLE_KEY to the client.
 */
export function createSupabaseServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  }

  if (!serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
