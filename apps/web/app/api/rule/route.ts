/**
 * POST /api/rule — turn a described approach into a rule.
 *
 * 105B under a strict JSON schema. The schema's enum is built from the
 * question's own keys, so the model cannot name a key the engine does not have.
 * Anything that does not come back clean becomes `unclear` — never a guess.
 */

import { complete, translate, SarvamError } from "@/lib/sarvam";
import { ruleMessages, ruleSchema } from "@/lib/prompts";
import { keyGuide, keysFor } from "@/lib/questions";
import { checkLimit, visitorOf, tooMany, bad, MAX_TRANSCRIPT_CHARS } from "@/lib/guard";
import { isEnglish } from "@/lib/script";
import { SARVAM, getLanguage } from "@invariant/config";
import { QUESTIONS } from "@invariant/engine";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limit = checkLimit(visitorOf(req));
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: { transcript?: string; questionId?: string; lang?: string };
  try {
    body = await req.json();
  } catch {
    return bad("expected JSON");
  }

  const transcript = (body.transcript ?? "").slice(0, MAX_TRANSCRIPT_CHARS).trim();
  if (!transcript) return bad("no transcript");

  const questionId = body.questionId ?? "";
  const keys = keysFor(questionId);
  if (keys.length === 0) return bad(`cannot test ideas on "${questionId}"`);

  const lang = body.lang ?? "hi-IN";
  if (!getLanguage(lang)) return bad(`unknown language ${lang}`);

  const scoreLabel =
    (QUESTIONS as Record<string, { scoreLabel: string }>)[questionId]?.scoreLabel ?? "the answer";

  let raw: string;
  try {
    raw = await complete({
      model: SARVAM.llm.model,
      messages: ruleMessages(transcript, keyGuide(questionId), lang, scoreLabel),
      schema: ruleSchema(keys),
      // Generous, because a readback that runs long truncates the JSON and
      // then there is no rule at all — only half of one.
      maxTokens: 900,
      temperature: 0.2,
    });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "Could not read that idea." },
      { status },
    );
  }

  // Past this point Sarvam answered. Anything we cannot make sense of is an
  // unclear idea, which is a real answer for the student — not a server error.
  // The question back has to be in the student's language too. Ours are written
  // in English, and now and then so is the model's.
  const unclear = async (question: string, readback = transcript) => {
    let asked = question;
    if (isEnglish(question)) asked = await translate(question, lang).catch(() => question);
    return Response.json({ rule: { kind: "unclear", question: asked }, readback });
  };

  try {
    const parsed = JSON.parse(raw) as {
      kind?: string;
      key?: string | null;
      direction?: string | null;
      question?: string | null;
      readback?: string;
    };

    const readback = (parsed.readback ?? "").trim() || transcript;

    // Validate hard. A sort rule naming an unknown key, or missing a direction,
    // is not nudged into something runnable — it becomes unclear.
    if (parsed.kind === "sort") {
      const key = parsed.key ?? "";
      const direction = parsed.direction ?? "";
      if (!keys.includes(key) || (direction !== "asc" && direction !== "desc")) {
        return await unclear("Which one did you mean to go by, and from which end?", readback);
      }
      return Response.json({ rule: { kind: "sort", key, direction }, readback });
    }

    if (parsed.kind === "try_all") return Response.json({ rule: { kind: "try_all" }, readback });
    if (parsed.kind === "unsupported")
      return Response.json({ rule: { kind: "unsupported" }, readback });

    return await unclear(
      parsed.question?.trim() || "Can you say which thing you would look at first?",
      readback,
    );
  } catch {
    // Truncated or malformed JSON. We genuinely do not know what they meant.
    return await unclear("I did not quite catch that. Which thing would you look at first?");
  }
}
