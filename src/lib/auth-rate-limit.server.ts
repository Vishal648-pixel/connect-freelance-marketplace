import { getRequestHeader, getRequestIP } from "@tanstack/react-start/server";
import { AUTH_RATE_LIMITS, createRateLimiter, pickClientIp, type AuthAction, type RateLimitResult } from "@/lib/rate-limit";

// Counters live in this Node process's memory: they reset when the server restarts,
// and each server copy keeps its own counts.
const limiters = {
  login: createRateLimiter(AUTH_RATE_LIMITS.login),
  signup: createRateLimiter(AUTH_RATE_LIMITS.signup),
  reset: createRateLimiter(AUTH_RATE_LIMITS.reset),
} satisfies Record<AuthAction, ReturnType<typeof createRateLimiter>>;

/** Uses up one try for the calling address and says whether it may go ahead. */
export function consumeAuthAttempt(action: AuthAction): RateLimitResult {
  let socketIp: string | undefined;
  try {
    socketIp = getRequestIP() ?? undefined;
  } catch {
    socketIp = undefined;
  }
  const ip = pickClientIp(socketIp, (name) => getRequestHeader(name) ?? undefined);
  return limiters[action].hit(ip);
}
