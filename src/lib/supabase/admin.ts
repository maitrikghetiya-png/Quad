import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv, getSupabaseSecretKey } from "./env";

/**
 * Server-only Supabase admin client that bypasses RLS.
 * Use strictly in trusted server contexts (audit logging, signed URLs, admin tasks).
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const secretKey = getSupabaseSecretKey();

  return createSupabaseClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
