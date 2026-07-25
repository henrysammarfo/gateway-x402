import type { Context, MiddlewareHandler, Next } from "hono";
import { timingSafeEqual } from "node:crypto";
import { env } from "../env.js";

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function clientIp(c: Context): string {
  const xf = c.req.header("x-forwarded-for");
  if (xf) return xf.split(",")[0]?.trim() || "anon";
  return c.req.header("x-real-ip") || "anon";
}

/**
 * Admin / cron — Bearer REINDEX_SECRET|CRON_SECRET or x-reindex-secret only.
 * Do NOT trust `x-vercel-cron: 1` alone (spoofable). Configure Vercel Cron with
 * CRON_SECRET so invocations send `Authorization: Bearer <CRON_SECRET>`.
 */
export function authorizeAdmin(c: Context): boolean {
  const secret = env.reindexSecret;
  if (!secret) return false;
  const auth = c.req.header("authorization") || "";
  if (auth.startsWith("Bearer ") && safeEqual(auth.slice(7), secret)) return true;
  const hdr = c.req.header("x-reindex-secret") || "";
  return Boolean(hdr) && safeEqual(hdr, secret);
}

/**
 * Manual endpoint registration.
 * Open only when REGISTER_OPEN=1; otherwise Bearer REGISTER_SECRET or admin secret.
 */
export function authorizeRegister(c: Context): boolean {
  if (["1", "true", "yes"].includes((process.env.REGISTER_OPEN || "").toLowerCase())) {
    return true;
  }
  const secret = process.env.REGISTER_SECRET || env.reindexSecret;
  if (!secret) return false;
  const auth = c.req.header("authorization") || "";
  if (auth.startsWith("Bearer ") && safeEqual(auth.slice(7), secret)) return true;
  const hdr = c.req.header("x-register-secret") || "";
  return Boolean(hdr) && safeEqual(hdr, secret);
}

/** Simple in-memory rate limit (per isolate — still cuts abuse bursts). */
export function rateLimit(opts: {
  windowMs: number;
  max: number;
  key?: (c: Context) => string;
}): MiddlewareHandler {
  const hits = new Map<string, { n: number; reset: number }>();
  return async (c, next) => {
    const key = (opts.key || clientIp)(c);
    const now = Date.now();
    let row = hits.get(key);
    if (!row || now > row.reset) {
      row = { n: 0, reset: now + opts.windowMs };
      hits.set(key, row);
    }
    row.n += 1;
    if (row.n > opts.max) {
      c.header("Retry-After", String(Math.ceil((row.reset - now) / 1000)));
      return c.json({ error: "rate_limited" }, 429);
    }
    await next();
  };
}

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "no-referrer");
  c.header("X-Frame-Options", "DENY");
  c.header("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
};

/** Soft wall-clock so serverless never hangs into multi-minute 504s. */
export async function withDeadline<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label}_deadline_${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function safeNext(c: Context, next: Next, label: string) {
  try {
    await next();
  } catch (e) {
    console.error(`[${label}]`, e);
    const msg = e instanceof Error ? e.message : "error";
    if (/timeout|deadline|canceling statement/i.test(msg)) {
      return c.json({ error: "temporarily_unavailable", detail: "timeout" }, 503);
    }
    return c.json({ error: "internal_error" }, 500);
  }
}
