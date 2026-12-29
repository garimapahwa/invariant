/**
 * POST /api/chat — the doubts tab.
 *
 * sarvam-105b-conversations. One hint, a question back, never the solution.
 * The history is sent by the client and never stored here.
 */

import { complete, translate, leaksSelectionRule, SarvamError } from "@/lib/sarvam";
import { chatMessages } from "@/lib/prompts";
import { checkLimit, visitorOf, tooMany, bad, MAX_QUESTION_CHARS, MAX_TRANSCRIPT_CHARS } from "@/lib/guard";
import { SARVAM, getLanguage } from "@invariant/config";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Msg {
  role: "user" | "assistant";
  content: string;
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

      reply = (
        await complete({
          model: SARVAM.chat.model,
          messages,
          maxTokens: 400,
          temperature: attempt === 0 ? 0.6 : 0.3,
        })
      ).trim();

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
        "Tell me instead: take any two requests that clash. What do you lose by keeping one of them?";
      return Response.json({ reply: language.voice ? safe : await translate(safe, lang) });
    }

    const out = language.voice ? reply : await translate(reply, lang);
    return Response.json({ reply: out.trim() });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "No answer just now." },
      { status },
    );
  }
}
