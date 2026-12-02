import { describe, expect, it } from "vitest";
import { AUTH_RATE_LIMITS, createRateLimiter, pickClientIp, rateLimitMessage } from "@/lib/rate-limit";

const MIN = 60_000;
const headers = (h: Record<string, string>) => (name: string) => h[name];

function tries(action: keyof typeof AUTH_RATE_LIMITS, count: number, at = 0) {
  const limiter = createRateLimiter(AUTH_RATE_LIMITS[action]);
  const results = Array.from({ length: count }, () => limiter.hit("1.2.3.4", at).allowed);
  return { limiter, results };
}

describe("Log in limit: 10 tries per 15 minutes per address", () => {
  it("allows 10 tries, blocks the 11th, and opens again after 15 minutes", () => {
    const { limiter, results } = tries("login", 11);
    expect(results.filter(Boolean)).toHaveLength(10);
    expect(results[10]).toBe(false);
    expect(limiter.hit("1.2.3.4", 15 * MIN - 1).allowed).toBe(false);
    expect(limiter.hit("1.2.3.4", 15 * MIN).allowed).toBe(true);
  });
  it("tells the visitor how long to wait", () => {
    const { limiter } = tries("login", 10);
    expect(limiter.hit("1.2.3.4", 5 * MIN).retryAfterSeconds).toBe(600);
  });
  it("counts each address separately", () => {
    const { limiter } = tries("login", 10);
    expect(limiter.hit("5.6.7.8", 0).allowed).toBe(true);
  });
});

describe("Sign up limit: 5 per hour per address", () => {
  it("blocks the 6th sign-up within an hour", () => {
    const { limiter, results } = tries("signup", 6);
    expect(results.filter(Boolean)).toHaveLength(5);
    expect(limiter.hit("1.2.3.4", 60 * MIN).allowed).toBe(true);
  });
});

describe("Password reset limit: 3 per 15 minutes per address", () => {
  it("blocks the 4th reset email", () => {
    const { results } = tries("reset", 4);
    expect(results).toEqual([true, true, true, false]);
  });
});

describe("Finding the visitor's address", () => {
  it("ignores forwarded headers when the visitor connects directly", () => {
    expect(pickClientIp("203.0.113.9", headers({ "x-forwarded-for": "9.9.9.9", "x-real-ip": "8.8.8.8" }))).toBe("203.0.113.9");
  });
  it("behind a local proxy, uses X-Real-IP, then the last X-Forwarded-For entry", () => {
    expect(pickClientIp("172.18.0.2", headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(pickClientIp("127.0.0.1", headers({ "x-forwarded-for": "6.6.6.6, 198.51.100.4" }))).toBe("198.51.100.4");
  });
  it("does not trust a faked CF-Connecting-IP when behind our own proxy", () => {
    expect(pickClientIp("10.0.0.5", headers({ "cf-connecting-ip": "6.6.6.6", "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
  });
  it("uses CF-Connecting-IP on edge hosting with no socket address", () => {
    expect(pickClientIp(undefined, headers({ "cf-connecting-ip": "198.51.100.7" }))).toBe("198.51.100.7");
  });
  it("treats IPv4-mapped IPv6 as the plain IPv4 address", () => {
    expect(pickClientIp("::ffff:203.0.113.9", headers({}))).toBe("203.0.113.9");
  });
});

describe("Wait message", () => {
  it("rounds up to whole minutes", () => {
    expect(rateLimitMessage(600)).toContain("10 minutes");
    expect(rateLimitMessage(45)).toContain("45 seconds");
  });
});
