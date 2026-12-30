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
import { givesItAway } from "@/lib/leaks";
import { hasEnglishStretch, inOwnScript, isEnglish } from "@/lib/script";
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

/** One line in the student's language. A failed translation keeps the line. */
async function carryOver(line: string, lang: string): Promise<string> {
  try {
    return await translate(line, lang);
  } catch {
    return line;
  }
}

/** The figures in a line: whole pairs like [0,3], then the numbers on their own. */
function figures(line: string): { pairs: string[]; numbers: string[] } {
  const tight = line.replace(/([[(,])\s+|\s+(?=[\]),])/g, "$1");
  const pairs = tight.match(/[[(]\d+,\d+[\])]/g) ?? [];
  return { pairs, numbers: tight.replace(/[[(]\d+,\d+[\])]/g, " ").match(/\d+/g) ?? [] };
}

const hasAll = (want: string[], got: string[]): boolean => {
  const left = [...got];
  return want.every((w) => {
    const at = left.indexOf(w);
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
};

/**
 * One step of the worked example, in the student's language.
 *
 * The figures are the whole point of a step, and the colloquial translation now
 * and then drops one: "[0,3] ends at 3" once came back in Tamil without the
 * [0,3]. So check they all arrived, and ask again in the plainer mode if not.
 *
 * Sanskrit and a few others write small numbers as words ("the second hour").
 * That is fine as long as every pair is there and no new number has appeared.
 * Anything less, and the student gets the English step rather than a wrong one.
 */
async function carryStep(line: string, lang: string): Promise<string> {
  if (lang === "en-IN") return line;
  const want = figures(line);
  let inWords: string | undefined;
  for (const mode of getLanguage(lang)?.voice ? [undefined, "formal"] : [undefined]) {
    try {
      const out = await translate(line, lang, mode);
      const got = figures(out);
      if (!hasAll(want.pairs, got.pairs)) continue;
      if (hasAll(want.numbers, got.numbers)) return out;
      if (got.numbers.every((n) => want.numbers.includes(n))) inWords ??= out;
    } catch {
      // The next mode, or the English line.
    }
  }
  return inWords ?? line;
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
    if (sentences.join("").length < MIN_USEFUL_CHARS) continue;
    return sentences;
  }
  return [];
}

/**
 * The retelling, always in the student's own script.
 *
 * Asked directly, 105B often answers a Hindi or Punjabi request in English
 * letters, or in plain English. Writing it in English and translating it comes
 * back in the right script every time (the walkthrough already works that way),
 * so that is the way out when the direct answer is not readable.
 */
async function retellFor(q: DemoQuestion, questionText: string, lang: string, variant: number): Promise<string[]> {
  const direct = await retell(q, questionText, lang, variant);
  if (lang === "en-IN" || direct.length === 0) return direct;

  const mixed = direct.some((x) => !isEnglish(x) && hasEnglishStretch(x));
  if (!mixed && inOwnScript(direct.join(" "), lang)) {
    return Promise.all(direct.map((x) => (isEnglish(x) ? carryOver(x, lang) : x)));
  }

  const english = isEnglish(direct.join(" ")) ? direct : await retell(q, questionText, "en-IN", variant);
  if (english.length === 0) return direct;
  return Promise.all(english.map((x) => carryOver(x, lang)));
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
      .filter((s) => !isPlaceholder(s) && !givesItAway(s))
      .slice(0, 3);

    // All or nothing on the walkthrough: half a chain of reasoning is worse
    // than none, because the student cannot tell a step is missing.
    if (walkthrough.length < 2) return { walkthrough: [], followUps };
    return { walkthrough, followUps };
  } catch {
    return empty;
  }
}

/**
 * How to read the worked example on the booking question.
 *
 * Which bookings clash is a fact, so code states it. The model sometimes got a
 * pair wrong, and a wrong fact in the student's own language is worse than none.
 */
function readBookings(input: string): string[] {
  const list = [...input.matchAll(/\[\s*(\d+)\s*,\s*(\d+)\s*\]/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  const lines: string[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const [a, b] = [list[i]!, list[j]!].sort((x, y) => x[0] - y[0]) as [readonly [number, number], readonly [number, number]];
      const [A, B] = [`[${a.join(",")}]`, `[${b.join(",")}]`];
      const from = Math.max(a[0], b[0]);
      const to = Math.min(a[1], b[1]);
      if (from < to) lines.push(`${A} and ${B} both want the ground from ${from} to ${to}, so they clash.`);
      else if (from === to) lines.push(`${A} ends at ${from} and ${B} starts at ${from}. They only touch, so they do not clash.`);
    }
  }
  return lines;
}

/** "1 minute", "2 minutes". */
const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** The same for the chai queue: what happens in the order the orders came in. */
function readChai(input: string, answer: number): string[] {
  const orders = [...input.matchAll(/\d+/g)].map((m) => Number(m[0]));
  if (orders.length < 2) return [];
  let clock = 0;
  let total = 0;
  const lines = orders.map((minutes) => {
    const waited = clock;
    total += waited;
    clock += minutes;
    return waited === 0
      ? `Serve people in the order they came. The order that needs ${count(minutes, "minute")} starts right away, and that customer waits 0 minutes.`
      : `Then the order that needs ${count(minutes, "minute")} starts after ${count(waited, "minute")}. That customer waits ${count(waited, "minute")}.`;
  });
  lines.push(`All the waiting added up is ${count(total, "minute")}.`);
  return [...lines, betterOrder(total, answer, "total waiting time")];
}

/** And for the assignments: when each one finishes, and how late that is. */
function readDeadlines(input: string, answer: number): string[] {
  const pile = [...input.matchAll(/\(\s*(\d+)\s*,\s*(\d+)\s*\)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  if (pile.length < 2) return [];
  let clock = 0;
  let worst = 0;
  const lines = pile.map(([hours, due]) => {
    clock += hours;
    const late = Math.max(0, clock - due);
    worst = Math.max(worst, late);
    const done = `(${hours},${due}) takes ${count(hours, "hour")} and its deadline is hour ${due}. If you go in the given order, it finishes at hour ${clock}`;
    return late === 0 ? `${done}, so it is not late.` : `${done}, so it is late by ${count(late, "hour")}.`;
  });
  lines.push(`The worst lateness here is ${count(worst, "hour")}.`);
  return [...lines, betterOrder(worst, answer, "worst lateness")];
}

/** Says that a better order exists, never which one: that is for the student. */
function betterOrder(got: number, answer: number, what: string): string {
  return got > answer
    ? `The answer is ${answer}, which means a different sequence gives a smaller ${what}. Finding that sequence is your job.`
    : `The answer ${answer} is the smallest possible ${what}.`;
}

/** The worked example read out by code, for the questions we wrote ourselves. */
function factsFor(q: DemoQuestion): string[] {
  const { input, answer } = q.example;
  if (q.id === "chai") return readChai(input, answer);
  if (q.id === "deadlines") return readDeadlines(input, answer);
  const clashes = readBookings(input);
  return clashes.length > 0 ? [...clashes, `The answer ${answer} is how many bookings you can keep.`] : [];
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

  // The walkthrough needs a worked example to talk about. An arbitrary page
  // does not have one, so there is nothing to walk through and we do not ask.
  const hasExample = Boolean(known && q.example.input);

  try {
    const [retelling, reasoning] = await Promise.all([
      language.voice
        ? retellFor(q, questionText, lang, body.variant ?? 0)
        : retell(q, questionText, "en-IN", body.variant ?? 0),
      hasExample ? reason(q) : Promise.resolve({ walkthrough: [], followUps: [] }),
    ]);

    let sentences = retelling;
    const facts = known ? factsFor(q) : [];
    let walkthrough = facts.length > 0 ? facts : reasoning.walkthrough;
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
    if (walkthrough.length > 0 && facts.length === 0) {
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
      Promise.all(walkthrough.map((x) => carryStep(x, lang))),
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
