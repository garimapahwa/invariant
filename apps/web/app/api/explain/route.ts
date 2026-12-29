/**
 * POST /api/explain — the retelling, as sentences.
 *
 * The question text is never stored. It arrives, goes to 105B, and is gone when
 * the response is written. For the 12 text-only languages 105B works in English
 * and sarvam-translate:v1 carries each sentence over.
 */

import { complete, translate, SarvamError } from "@/lib/sarvam";
import { explainMessages, EXPLAIN_SCHEMA } from "@/lib/prompts";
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

  try {
    // 105B occasionally returns a schema-valid but empty retelling — three
    // items of "...". Ask once more, cooler, before giving up.
    let sentences: string[] = [];
    for (const temperature of [0.7, 0.3]) {
      const raw = await complete({
        model: SARVAM.llm.model,
        messages: explainMessages({ ...q, text: questionText }, writeIn, body.variant ?? 0),
        schema: EXPLAIN_SCHEMA,
        maxTokens: 1200,
        temperature,
      });

      const parsed = JSON.parse(raw) as { sentences?: unknown };
      sentences = Array.isArray(parsed.sentences)
        ? parsed.sentences.filter(isRealSentence).map((s) => s.trim())
        : [];

      if (sentences.join("").length >= MIN_USEFUL_CHARS) break;
      sentences = [];
    }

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

    if (!language.voice) {
      sentences = await Promise.all(sentences.map((s) => translate(s, lang)));
    }

    return Response.json({ sentences });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "Sarvam did not answer." },
      { status },
    );
  }
}
