import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// The owner's own Supabase project. The URL and publishable key are public values
// (safe in browser code); row-level security in that project protects the data.
export const SUPABASE_URL = "https://dbvbdnlxdykadirmbrsz.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_xYdeTkbCSkHNK6AixPRwdA_zk6GKk3R";

// sb_publishable_ keys are opaque (not JWTs): send them as `apikey`, never as a Bearer token.
function supabaseFetch(input: RequestInfo | URL, init?: RequestInit) {
  const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
  if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  if (headers.get("Authorization") === `Bearer ${SUPABASE_PUBLISHABLE_KEY}`) headers.delete("Authorization");
  headers.set("apikey", SUPABASE_PUBLISHABLE_KEY);
  return fetch(input, { ...init, headers });
}

function createSupabaseClient() {
  const isBrowser = typeof window !== "undefined";
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch: supabaseFetch },
    auth: { persistSession: isBrowser, autoRefreshToken: isBrowser, detectSessionInUrl: isBrowser },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// Created on first use so SSR never touches browser storage at import time.
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop) {
    if (!_supabase) _supabase = createSupabaseClient();
    const value = Reflect.get(_supabase, prop, _supabase);
    return typeof value === "function" ? value.bind(_supabase) : value;
  },
});
