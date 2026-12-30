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
import { SARVAM, getLanguage } from "@invariant/config";
import { QUESTIONS } from "@invariant/engine";
import { SOURCE, hasString, makeT, type StringKey } from "@invariant/panel/words";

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

  const read = () =>
    complete({
      model: SARVAM.llm.model,
      messages: ruleMessages(transcript, keyGuide(questionId), scoreLabel),
      schema: ruleSchema(keys),
      maxTokens: 900,
      temperature: 0.1,
    });

  let parsed: Parsed | null;
  try {
    // An answer that is not whole JSON says nothing about the student's idea,
    // so it is asked again rather than handed to them as "I did not catch that".
    parsed = parse(await read()) ?? parse(await read());
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "Could not read that idea." },
      { status },
    );
  }

  // Past this point Sarvam answered. Anything we cannot make sense of is an
  // unclear idea, which is a real answer for the student — not a server error.
  const inTheirs = (text: string) =>
    lang === "en-IN" ? Promise.resolve(text) : translate(text, lang).catch(() => text);
  const unclear = async (question: string) =>
    Response.json({ rule: { kind: "unclear", question: await inTheirs(question) }, readback: transcript });

  /** The rule in words: our own line where we have one, Sarvam's translation where not. */
  const readBack = (key: string) => {
    if (!(key in SOURCE)) return Promise.resolve(transcript);
    const line = key as StringKey;
    return hasString(lang, line)
      ? Promise.resolve(makeT(lang)(line))
      : inTheirs(makeT("en-IN")(line));
  };

  if (!parsed) return await unclear("Which thing would you look at first?");

  // Validate hard. A sort rule naming an unknown key, or missing a direction,
  // is not nudged into something runnable — it becomes unclear.
  if (parsed.kind === "sort") {
    const key = parsed.key ?? "";
    const direction = parsed.direction ?? "";
    if (!keys.includes(key) || (direction !== "asc" && direction !== "desc")) {
      return await unclear("Which one did you mean to go by, and from which end?");
    }
    return Response.json({
      rule: { kind: "sort", key, direction },
      readback: await readBack(`rule.${questionId}.${key}.${direction}`),
    });
  }

  if (parsed.kind === "try_all")
    return Response.json({ rule: { kind: "try_all" }, readback: await readBack("rule.all") });
  if (parsed.kind === "unsupported")
    return Response.json({ rule: { kind: "unsupported" }, readback: transcript });

  return await unclear(parsed.question?.trim() || "Can you say which thing you would look at first?");
}

interface Parsed {
  kind?: string;
  key?: string | null;
  direction?: string | null;
  question?: string | null;
}

function parse(raw: string): Parsed | null {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === "object" && value !== null ? (value as Parsed) : null;
  } catch {
    return null;
  }
}
