import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * The one Supabase client. Browser only: call it from effects and event handlers, never while
 * rendering on the server. Throws a readable error when the env vars are missing.
 */
export function getSupabase(): SupabaseClient {
  if (typeof window === "undefined") {
    throw new Error("Supabase can only be used in the browser");
  }
  if (client) return client;

  const url: unknown = import.meta.env["VITE_SUPABASE_URL"];
  const key: unknown = import.meta.env["VITE_SUPABASE_ANON_KEY"];
  if (typeof url !== "string" || url === "" || typeof key !== "string" || key === "") {
    throw new Error(
      "Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, then restart.",
    );
  }
  client = createClient(url, key);
  return client;
}
