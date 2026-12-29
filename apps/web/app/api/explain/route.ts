/**
 * POST /api/explain — the retelling, the reasoning, and what to ask next.
 *
 * Three things come back:
 *   - `sentences`, the retelling, which is what gets read aloud
 *   - `walkthrough`, why the worked example comes out the way it does
 *   - `followUps`, three questions this student would plausibly ask next
 *
 * Two 105B calls, run side by side rather than one call asking for all three.
 * Asked for everything at once the model collapses into placeholders, and the
 * retelling is the thing the voice button exists for, so it gets a request of
 * its own. Only `sentences` is required: a walkthrough that fails, comes back
 * thin, or trips the leak check is dropped, and the retelling still ships.
 *
 * The question text is never stored. It arrives, goes to 105B, and is gone when
 * the response is written. For the 12 text-only languages 105B works in English
 * and sarvam-translate:v1 carries each line over.
 */

import { complete, translate, leaksSelectionRule, SarvamError } from "@/lib/sarvam";
import {
  explainMessages,
  EXPLAIN_SCHEMA,
  walkthroughMessages,
  WALKTHROUGH_SCHEMA,
} from "@/lib/prompts";
import { getDemoQuestion, DEMO_QUESTIONS, type DemoQuestion } from "@/lib/questions";
import { checkLimit, visitorOf, tooMany, bad, MAX_QUESTION_CHARS } from "@/lib/guard";
import { SARVAM, getLanguage, LIMITS } from "@invariant/config";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Below this the retelling is not worth speaking, whatever the model called it. */
const MIN_USEFUL_CHARS = 120;

/** A sentence has to have letters in it. "..." does not count. */
function isRealSentence(s: unknown): s is string {
  if (typeof s !== "string") return false;
  const trimmed = s.trim();
  if (trimmed.length < 2) return false;
  // Any letter from any script we support.
  return /\p{L}/u.test(trimmed);
}

/** Whatever the model put in an array field, as real trimmed strings. */
function clean(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isRealSentence).map((s) => s.trim()) : [];
}

/**
 * The retelling.
 *
 * 105B occasionally returns something schema-valid but useless — three items of
 * "...", or literal placeholders like "sentence2". Ask once more, cooler,
 * before giving up on it.
 */
async function retell(
  q: DemoQuestion,
  questionText: string,
  writeIn: string,
  variant: number,
): Promise<string[]> {
  /*
   * Retry across the STORY as well as the temperature.
   *
   * Some stories reliably break the model: asked for variant 0 in English it
   * returns an empty retelling every time, at any temperature, while variant 1
   * on the same question works. Retrying the same prompt twice therefore fixed
   * nothing, and because the 12 text-only languages are all written in English
   * first, one bad story took out half the language list — and English itself,
   * which is the default for anyone who does not change it.
   *
   * So later attempts move to a different everyday story. The student gets a
   * retelling; which story it uses is not something they asked for.
   */
  const attempts = [
    { temperature: 0.7, variant },
    { temperature: 0.3, variant },
    { temperature: 0.6, variant: variant + 1 },
    { temperature: 0.5, variant: variant + 2 },
  ];

  for (const attempt of attempts) {
    let raw: string;
    try {
      raw = await complete({
        model: SARVAM.llm.model,
        messages: explainMessages({ ...q, text: questionText }, writeIn, attempt.variant),
        schema: EXPLAIN_SCHEMA,
        maxTokens: 1200,
        temperature: attempt.temperature,
      });
    } catch (err) {
      // A rate limit is worth surfacing; anything else gets another story.
      if (err instanceof SarvamError && err.status === 429) throw err;
      continue;
    }

    let parsed: { sentences?: unknown };
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue; // truncated or malformed: another attempt, not an error
    }

    const sentences = clean(parsed.sentences).filter((s) => !isPlaceholder(s));
    if (sentences.join("").length >= MIN_USEFUL_CHARS) return sentences;
  }
  return [];
}

/**
 * The reasoning and the follow-ups.
 *
 * Always written in English and translated afterwards, even for the eleven
 * languages 105B normally writes in directly. Asked for this particular thing
 * in Hindi or Tamil the model returns "..." for every field; the identical
 * request in English comes back clean. See walkthroughMessages.
 *
 * Best effort: a failure here costs the student the extra reading, not the
 * retelling, so it never throws.
 */
async function reason(q: DemoQuestion): Promise<{ walkthrough: string[]; followUps: string[] }> {
  const empty = { walkthrough: [], followUps: [] };
  try {
    const raw = await complete({
      model: SARVAM.llm.model,
      messages: walkthroughMessages(q, "en-IN"),
      schema: WALKTHROUGH_SCHEMA,
      maxTokens: 1000,
      temperature: 0.6,
    });

    const parsed = JSON.parse(raw) as { walkthrough?: unknown; followUps?: unknown };
    const walkthrough = clean(parsed.walkthrough).filter((s) => !isPlaceholder(s));
    const followUps = clean(parsed.followUps)
      .filter((s) => !isPlaceholder(s))
      .slice(0, 3);

    // All or nothing on the walkthrough: half a chain of reasoning is worse
    // than none, because the student cannot tell a step is missing.
    if (walkthrough.length < 2) return { walkthrough: [], followUps };
    return { walkthrough, followUps };
  } catch {
    return empty;
  }
}

/** The model's own filler, when it gives up: "sentence2", "step 3", "...". */
function isPlaceholder(s: string): boolean {
  return /^(sentence|step|point|item|question|followup|follow-up)\s*\d*$/i.test(s.trim());
}

export async function POST(req: Request) {
  const limit = checkLimit(visitorOf(req));
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: { questionText?: string; lang?: string; variant?: number; questionId?: string };
  try {
    body = await req.json();
  } catch {
    return bad("expected JSON");
  }

  const lang = body.lang ?? "hi-IN";
  const language = getLanguage(lang);
  if (!language) return bad(`unknown language ${lang}`);

  const questionText = (body.questionText ?? "").slice(0, MAX_QUESTION_CHARS).trim();
  if (!questionText) return bad("no question text");

  // A demo question brings its own worked example, whose answer came from the
  // engine. An arbitrary page cannot, so the model gets no example to lean on
  // and is told to use only what is in the question.
  const known = body.questionId ? getDemoQuestion(body.questionId) : undefined;
  const q: DemoQuestion = known ?? {
    ...(DEMO_QUESTIONS[0] as DemoQuestion),
    id: "bookings",
    title: "",
    text: questionText,
    example: { input: "", answer: 0, asksFor: "" },
    constraints: [],
  };

  // 105B writes in the 11 voice languages directly; the other 12 go via English.
  const writeIn = language.voice ? lang : "en-IN";

  // The walkthrough needs a worked example to talk about. An arbitrary page
  // does not have one, so there is nothing to walk through and we do not ask.
  const hasExample = Boolean(known && q.example.input);

  try {
    const [retelling, reasoning] = await Promise.all([
      retell(q, questionText, writeIn, body.variant ?? 0),
      hasExample ? reason(q) : Promise.resolve({ walkthrough: [], followUps: [] }),
    ]);

    let sentences = retelling;
    let walkthrough = reasoning.walkthrough;
    let followUps = reasoning.followUps;

    if (sentences.length === 0) {
      return Response.json(
        { error: "sarvam", message: "The explanation came back empty." },
        { status: 502 },
      );
    }

    // Keep the whole retelling inside the stated cap.
    let used = 0;
    sentences = sentences.filter((s) => {
      used += s.length;
      return used <= LIMITS.explanationMaxChars;
    });

    // The walkthrough is the part most likely to slip and name a selection
    // rule, so Prism reads it before anyone sees it. A walkthrough that leaks
    // is dropped — the retelling still goes out, and the student still gets the
    // chance to work the rule out themselves.
    if (walkthrough.length > 0) {
      try {
        if ((await leaksSelectionRule(walkthrough.join(" "))) >= 0.5) walkthrough = [];
      } catch {
        // Prism down. Keep the walkthrough: the prompt is the first line of
        // defence and the backstop is not available to second it.
      }
    }

    // The retelling was written in the student's language unless the language
    // has no voice. The walkthrough is always written in English, so it is
    // always carried over — translate() returns its input unchanged for en-IN.
    const [s, w, f] = await Promise.all([
      language.voice ? sentences : Promise.all(sentences.map((x) => translate(x, lang))),
      Promise.all(walkthrough.map((x) => translate(x, lang))),
      Promise.all(followUps.map((x) => translate(x, lang))),
    ]);
    sentences = s;
    walkthrough = w;
    followUps = f;

    return Response.json({ sentences, walkthrough, followUps });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "Sarvam did not answer." },
      { status },
    );
  }
}
