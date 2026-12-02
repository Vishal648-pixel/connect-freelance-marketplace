/**
 * IP-based attempt limits for log in, sign up and password reset.
 * Pure helpers (no server imports) so they can be unit tested.
 */

export type RateLimitRule = { limit: number; windowMs: number };
export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterSeconds: number };
export type AuthAction = "login" | "signup" | "reset";

const MINUTE = 60_000;

/** How many tries one network address gets in each window. */
export const AUTH_RATE_LIMITS: Record<AuthAction, RateLimitRule> = {
  login: { limit: 10, windowMs: 15 * MINUTE },
  signup: { limit: 5, windowMs: 60 * MINUTE },
  reset: { limit: 3, windowMs: 15 * MINUTE },
};

export const AUTH_ACTIONS = Object.keys(AUTH_RATE_LIMITS) as AuthAction[];

/** Sliding-window counter kept in the server's memory. */
export function createRateLimiter(rule: RateLimitRule, maxKeys = 10_000) {
  const hits = new Map<string, number[]>();

  function prune(now: number) {
    const since = now - rule.windowMs;
    for (const [key, times] of hits) {
      const last = times[times.length - 1];
      if (last === undefined || last <= since) hits.delete(key);
    }
    // Still too many addresses: drop the oldest ones first.
    for (const key of hits.keys()) {
      if (hits.size <= maxKeys) break;
      hits.delete(key);
    }
  }

  return {
    hit(key: string, now = Date.now()): RateLimitResult {
      const since = now - rule.windowMs;
      const recent = (hits.get(key) ?? []).filter((t) => t > since);
      const oldest = recent[0];
      if (recent.length >= rule.limit && oldest !== undefined) {
        hits.set(key, recent);
        const retryAfterSeconds = Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000));
        return { allowed: false, remaining: 0, retryAfterSeconds };
      }
      recent.push(now);
      hits.delete(key);
      hits.set(key, recent);
      if (hits.size > maxKeys) prune(now);
      return { allowed: true, remaining: rule.limit - recent.length, retryAfterSeconds: 0 };
    },
    size: () => hits.size,
    clear: () => hits.clear(),
  };
}

function normalizeIp(value: string | undefined) {
  const ip = value?.trim().replace(/^\[|\]$/g, "") ?? "";
  if (!ip || ip.length > 64 || !/^[0-9a-fA-F:.]+$/.test(ip)) return undefined;
  return ip.toLowerCase().startsWith("::ffff:") && ip.includes(".") ? ip.slice(7) : ip.toLowerCase();
}

/** Loopback, private LAN, Docker and carrier-grade NAT ranges: these mean a proxy sits in front. */
export function isPrivateIp(ip: string) {
  if (ip === "::1" || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80")) return true;
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n))) return false;
  const [a = -1, b = -1] = parts;
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}

/**
 * Picks the visitor's address without trusting headers a visitor could fake:
 * - a public socket address is the visitor itself, so headers are ignored;
 * - behind our own proxy (private socket address, e.g. Nginx on EC2) we use X-Real-IP,
 *   then the last X-Forwarded-For entry, which that proxy appended;
 * - with no socket address (edge hosting) we use the host's CF-Connecting-IP.
 */
export function pickClientIp(socketIp: string | undefined, header: (name: string) => string | undefined): string {
  const direct = normalizeIp(socketIp);
  if (direct && !isPrivateIp(direct)) return direct;
  const forwarded = header("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  const fromProxy = normalizeIp(header("x-real-ip")) ?? normalizeIp(forwarded[forwarded.length - 1]);
  if (direct) return fromProxy ?? direct;
  return normalizeIp(header("cf-connecting-ip")) ?? fromProxy ?? "unknown";
}

/** Plain sentence shown when an address has used up its tries. */
export function rateLimitMessage(retryAfterSeconds: number) {
  const wait = retryAfterSeconds < 60
    ? `${Math.max(1, Math.ceil(retryAfterSeconds))} seconds`
    : `${Math.ceil(retryAfterSeconds / 60)} minute${Math.ceil(retryAfterSeconds / 60) === 1 ? "" : "s"}`;
  return `You've made several attempts from this network. Please wait ${wait} and try again.`;
}
