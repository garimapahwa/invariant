/**
 * POST /api/speak — one sentence of audio.
 *
 * One sentence per call is what lets sound start before the whole explanation
 * is ready. Bulbul's base64 wav is passed straight through; the browser caches
 * it, so a replay costs nothing.
 */

import { speak, SarvamError } from "@/lib/sarvam";
import { checkLimit, visitorOf, tooMany, bad } from "@/lib/guard";
import { SARVAM, getLanguage } from "@invariant/config";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limit = checkLimit(visitorOf(req), "speech");
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: { text?: string; lang?: string; pace?: number };
  try {
    body = await req.json();
  } catch {
    return bad("expected JSON");
  }

  const text = (body.text ?? "").trim();
  if (!text) return bad("no text");
  // Never spend a TTS call on punctuation. Bulbul is billed per character.
  if (!/\p{L}/u.test(text)) return bad("nothing to say");
  if (text.length > SARVAM.tts.maxChars) return bad("text too long for one call");

  const lang = body.lang ?? "hi-IN";
  const language = getLanguage(lang);
  if (!language) return bad(`unknown language ${lang}`);
  if (!language.voice) return bad(`${language.english} is text only for now`);

  try {
    const audio = await speak(text, lang, body.pace);
    return Response.json({ audio });
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "The voice is not answering." },
      { status },
    );
  }
}
