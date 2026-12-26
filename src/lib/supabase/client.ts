import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

let browserClient: ReturnType<typeof createBrowserClient<Database>> | null =
  null;

/**
 * Returns a singleton browser Supabase client for Client Components.
 */
export function createClient() {
  if (browserClient) {
    return browserClient;
  }

  const { url, key } = getSupabasePublicEnv();
  browserClient = createBrowserClient<Database>(url, key);
  return browserClient;
}
