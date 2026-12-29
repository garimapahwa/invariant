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
const globalDays = {
  ask: { count: 0, resetAt: Date.now() + 86_400_000 },
  speech: { count: 0, resetAt: Date.now() + 86_400_000 },
};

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

/**
 * One explanation is a single question but seven or eight spoken sentences.
 * Counted together, three explanations in a minute used up the whole allowance
 * and the panel said Sarvam was down. So speech is counted on its own.
 */
export function checkLimit(visitor: string, kind: "ask" | "speech" = "ask"): Limited {
  const now = Date.now();
  const L = LIMITS.rateLimit;
  const [perMinute, perDay, perDayGlobal] =
    kind === "speech"
      ? [L.speechPerVisitorPerMinute, L.speechPerVisitorPerDay, L.speechPerDayGlobal]
      : [L.perVisitorPerMinute, L.perVisitorPerDay, L.perDayGlobal];

  if (now > globalDays[kind].resetAt) globalDays[kind] = { count: 0, resetAt: now + DAY };
  const globalDay = globalDays[kind];
  if (globalDay.count >= perDayGlobal) {
    return { ok: false, retryAfter: Math.ceil((globalDay.resetAt - now) / 1000) };
  }

  const id = `${kind}:${visitor}`;
  let b = buckets.get(id);
  if (!b) {
    b = { minute: { count: 0, resetAt: now + MINUTE }, day: { count: 0, resetAt: now + DAY } };
    buckets.set(id, b);
  }
  if (now > b.minute.resetAt) b.minute = { count: 0, resetAt: now + MINUTE };
  if (now > b.day.resetAt) b.day = { count: 0, resetAt: now + DAY };

  if (b.minute.count >= perMinute) {
    return { ok: false, retryAfter: Math.ceil((b.minute.resetAt - now) / 1000) };
  }
  if (b.day.count >= perDay) {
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
