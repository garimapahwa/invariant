/**
 * Rate limiting and request shaping.
 *
 * In-memory, per server instance. On Vercel that means a cold start resets the
 * counters and two instances count separately — so this is a cost guard and a
 * politeness guard, not a security boundary. It is the honest version of what
 * a hackathon build can do without a database, and the README says so.
 */

import { LIMITS } from "@invariant/config";

interface Bucket {
  minute: { count: number; resetAt: number };
  day: { count: number; resetAt: number };
}

const buckets = new Map<string, Bucket>();
let globalDay = { count: 0, resetAt: Date.now() + 86_400_000 };

const MINUTE = 60_000;
const DAY = 86_400_000;

/** A coarse visitor id. We never store it, and it never reaches a log. */
export function visitorOf(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  const ip = fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return ip;
}

export interface Limited {
  ok: boolean;
  retryAfter?: number;
}

export function checkLimit(visitor: string): Limited {
  const now = Date.now();

  if (now > globalDay.resetAt) globalDay = { count: 0, resetAt: now + DAY };
  if (globalDay.count >= LIMITS.rateLimit.perDayGlobal) {
    return { ok: false, retryAfter: Math.ceil((globalDay.resetAt - now) / 1000) };
  }

  let b = buckets.get(visitor);
  if (!b) {
    b = { minute: { count: 0, resetAt: now + MINUTE }, day: { count: 0, resetAt: now + DAY } };
    buckets.set(visitor, b);
  }
  if (now > b.minute.resetAt) b.minute = { count: 0, resetAt: now + MINUTE };
  if (now > b.day.resetAt) b.day = { count: 0, resetAt: now + DAY };

  if (b.minute.count >= LIMITS.rateLimit.perVisitorPerMinute) {
    return { ok: false, retryAfter: Math.ceil((b.minute.resetAt - now) / 1000) };
  }
  if (b.day.count >= LIMITS.rateLimit.perVisitorPerDay) {
    return { ok: false, retryAfter: Math.ceil((b.day.resetAt - now) / 1000) };
  }

  b.minute.count++;
  b.day.count++;
  globalDay.count++;

  // Keep the map from growing without bound on a long-lived instance.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (now > v.day.resetAt) buckets.delete(k);
    }
  }

  return { ok: true };
}

export function tooMany(retryAfter?: number): Response {
  return Response.json(
    { error: "rate_limit", message: "Too many requests. Give it a minute." },
    { status: 429, headers: retryAfter ? { "Retry-After": String(retryAfter) } : {} },
  );
}

export function bad(message: string): Response {
  return Response.json({ error: "bad_request", message }, { status: 400 });
}

/**
 * Cap how much text a caller can push through us. The question on a problem
 * page is a few thousand characters; anything far beyond that is not a question.
 */
export const MAX_QUESTION_CHARS = 12_000;
export const MAX_TRANSCRIPT_CHARS = 1_000;
export const MAX_AUDIO_BYTES = 6 * 1024 * 1024;
