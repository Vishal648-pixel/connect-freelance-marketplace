import { createMiddleware } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/external-supabase/client";

/**
 * Sends the signed-in user's session from the owner's Supabase project with the call,
 * then on the server checks it with Supabase Auth and tells the handler who is calling.
 * Handlers decide what that person may read or change.
 */
export const requireExternalAuth = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    return next({ headers: token ? { "x-connect-auth": `Bearer ${token}` } : {} });
  })
  .server(async ({ next }) => {
    const header = getRequestHeader("x-connect-auth") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token || token.split(".").length !== 3) throw new Error("Please log in first.");
    const userClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      global: {
        headers: { Authorization: `Bearer ${token}` },
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          headers.set("apikey", SUPABASE_PUBLISHABLE_KEY);
          return fetch(input, { ...init, headers });
        },
      },
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await userClient.auth.getUser(token);
    if (error || !data.user) throw new Error("Your session has expired. Please log in again.");
    const meta = data.user.user_metadata ?? {};
    const name = meta["full_name"] ?? meta["name"];
    return next({
      context: {
        userId: data.user.id,
        userName: typeof name === "string" ? name : "",
        signupAccountType: meta["account_type"] as unknown,
      },
    });
  });
