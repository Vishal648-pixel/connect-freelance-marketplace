import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit.server";

/**
 * Called by the log in, sign up and forgot-password forms right before they contact
 * the sign-in service. Each network address gets a limited number of tries.
 */
export const checkAuthAttempt = createServerFn({ method: "POST" })
  .inputValidator((data: { action: "login" | "signup" | "reset" }) =>
    z.object({ action: z.enum(["login", "signup", "reset"]) }).parse(data),
  )
  .handler(async ({ data }) => {
    const result = consumeAuthAttempt(data.action);
    return { allowed: result.allowed, retryAfterSeconds: result.retryAfterSeconds };
  });
