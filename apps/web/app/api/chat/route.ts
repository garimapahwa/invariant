/**
 * POST /api/chat — the doubts tab.
 *
 * sarvam-105b-conversations. One hint, a question back, never the solution.
 * The history is sent by the client and never stored here.
 */

import { complete, translate, leaksSelectionRule, SarvamError } from "@/lib/sarvam";
import { chatMessages, followUpMessages, FOLLOWUP_SCHEMA } from "@/lib/prompts";
import { checkLimit, visitorOf, tooMany, bad, MAX_QUESTION_CHARS, MAX_TRANSCRIPT_CHARS } from "@/lib/guard";
import { givesItAway } from "@/lib/leaks";
import { inEnglishLetters, inOwnScript, isEnglish } from "@/lib/script";
import { SARVAM, getLanguage } from "@invariant/config";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Msg {
  role: "user" | "assistant";
  content: string;
}

/** The model's own filler when it gives up on a structured reply. */
function isPlaceholder(s: string): boolean {
  return /^(\.{2,}|…|question|followup|follow-up|q)\s*\d*$/i.test(s.trim());
}

/**
 * Three questions to offer as chips.
 *
 * Written in English and translated, even for the languages 105B writes in
 * directly: asked for a short structured list in Hindi or Tamil the model
 * tends to return "..." for every item, while the same request in English
 * comes back clean. translate() returns its input unchanged for en-IN.
 *
 * Best effort by design: if this call fails, times out or comes back malformed,
 * the student gets their reply with no chips rather than an error.
 */
async function suggestFollowUps(
  questionText: string,
  lang: string,
  lastQuestion: string,
  lastReply: string,
): Promise<string[]> {
  try {
    const raw = await complete({
      model: SARVAM.llm.model,
      messages: followUpMessages(questionText, "en-IN", lastQuestion, lastReply),
      schema: FOLLOWUP_SCHEMA,
      maxTokens: 400,
      temperature: 0.7,
    });

    const parsed = JSON.parse(raw) as { followUps?: unknown };
    const list = Array.isArray(parsed.followUps)
      ? parsed.followUps
          .filter((s): s is string => typeof s === "string" && /\p{L}/u.test(s))
          .map((s) => s.trim())
          .filter((s) => !isPlaceholder(s) && !givesItAway(s))
          .slice(0, 3)
      : [];

    if (list.length === 0) return [];
    return await Promise.all(list.map((s) => translate(s, lang)));
  } catch {
    return [];
  }
}

/**
 * One reply, with a second chance.
 *
 * The chat model now and then errors or sends nothing back. One hiccup should
 * not end the conversation, so try it again, then ask the larger model. A rate
 * limit is still raised, because asking again only makes that worse.
 */
async function answer(messages: Parameters<typeof complete>[0]["messages"], temperature: number): Promise<string> {
  let last: unknown;
  for (const model of [SARVAM.chat.model, SARVAM.chat.model, SARVAM.llm.model]) {
    try {
      const text = (
        await complete({ model, messages, maxTokens: model === SARVAM.llm.model ? 1200 : 400, temperature })
      ).trim();
      if (/\p{L}/u.test(text)) return text;
      last = new SarvamError("empty reply");
    } catch (err) {
      if (err instanceof SarvamError && err.status === 429) throw err;
      last = err;
    }
  }
  throw last;
}

export async function POST(req: Request) {
  const limit = checkLimit(visitorOf(req));
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: { questionText?: string; lang?: string; history?: Msg[]; message?: string };
  try {
    body = await req.json();
  } catch {
    return bad("expected JSON");
  }

  const message = (body.message ?? "").slice(0, MAX_TRANSCRIPT_CHARS).trim();
  if (!message) return bad("no message");

  const questionText = (body.questionText ?? "").slice(0, MAX_QUESTION_CHARS).trim();
  const lang = body.lang ?? "hi-IN";
  const language = getLanguage(lang);
  if (!language) return bad(`unknown language ${lang}`);

  const history = Array.isArray(body.history)
    ? body.history
        .filter((m): m is Msg => m?.role === "user" || m?.role === "assistant")
        .slice(-8)
        .map((m) => ({ role: m.role, content: String(m.content).slice(0, MAX_TRANSCRIPT_CHARS) }))
    : [];

  const writeIn = language.voice ? lang : "en-IN";

  try {
    const base = chatMessages(questionText, writeIn, history, message);

    // Generate, then have Prism read it back. A reply that gives away which
    // item to pick first is thrown away, not shipped — one retry with a
    // sharper warning, then a safe fixed line rather than a leak.
    let reply = "";
    let leaked = false;
    // True when `reply` is in English and still has to be carried over.
    let carry = !language.voice;

    for (let attempt = 0; attempt < 2; attempt++) {
      const messages =
        attempt === 0
          ? base
          : [
              ...base,
              {
                role: "system" as const,
                content:
                  "Your previous reply gave away which item to pick first. Do not name or hint at " +
                  "any selection rule. Explain one word from the question, or ask them what they " +
                  "think happens in one specific case. Nothing more.",
              },
            ];

      const temperature = attempt === 0 ? 0.6 : 0.3;
      reply = await answer(messages, temperature);

      // Same slip as the retelling: now and then a Hindi or Gujarati reply comes
      // back in English, in English letters, or in the language used before. And
      // for the 12 text-only languages the reply has to be English, but a doubt
      // typed in Urdu pulls it into Urdu, which the translator then garbles.
      // English is translated. Anything else is asked for again, in English.
      carry = !language.voice || !inOwnScript(reply, lang);
      if (carry && !isEnglish(reply)) {
        reply = await answer(
          [
            ...chatMessages(questionText, "en-IN", [], message),
            ...messages.slice(base.length),
            { role: "system" as const, content: "Write this reply in English only. It is translated for the student afterwards." },
          ],
          temperature,
        );
        if (!inEnglishLetters(reply)) reply = "In your own words, what do you think the question wants you to find?";
      }

      try {
        leaked = (await leaksSelectionRule(reply)) >= 0.5;
      } catch {
        leaked = false; // Prism down: ship the reply rather than block the student
      }
      if (!leaked) break;
    }

    if (leaked) {
      // Fixed template — no model output, so nothing to leak.
      const safe =
        "Nice try. That part you have to find yourself — that is the whole point of this. " +
        "Tell me instead: in your own words, what does the question want you to find?";
      return Response.json({ reply: await translate(safe, lang) });
    }

    const out = (carry ? await translate(reply, lang) : reply).trim();

    // Three things worth asking next. A student who does not know what to ask
    // is exactly the student this is for, so the chips matter — but they are a
    // convenience, and a failure here must not cost them the reply.
    const followUps = await suggestFollowUps(questionText, lang, message, reply);

    return Response.json({ reply: out, followUps });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "No answer just now." },
      { status },
    );
  }
}
