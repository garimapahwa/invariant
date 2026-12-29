/**
 * POST /api/confirm — Prism's yes/no on whether the rule matches what was said.
 *
 * Prism returns `noul`, a probability, with no boolean and no confidence field.
 * The threshold lives in the config; below it the panel asks a follow-up
 * instead of running something the student did not mean.
 */

import { confirmRule, SarvamError } from "@/lib/sarvam";
import { checkLimit, visitorOf, tooMany, bad, MAX_TRANSCRIPT_CHARS } from "@/lib/guard";
import { SARVAM } from "@invariant/config";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limit = checkLimit(visitorOf(req));
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: { transcript?: string; readback?: string };
  try {
    body = await req.json();
  } catch {
    return bad("expected JSON");
  }

  const transcript = (body.transcript ?? "").slice(0, MAX_TRANSCRIPT_CHARS).trim();
  const readback = (body.readback ?? "").slice(0, MAX_TRANSCRIPT_CHARS).trim();
  if (!transcript || !readback) return bad("need both transcript and readback");

  try {
    const noul = await confirmRule(transcript, readback);
    return Response.json({
      noul,
      ...(noul < SARVAM.prism.threshold
        ? { followUp: "I am not sure I got that right. Can you say it once more?" }
        : {}),
    });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "Could not check that." },
      { status },
    );
  }
}
