/**
 * POST /api/transcribe — speech to text.
 *
 * The clip is forwarded to Saaras and dropped. Nothing is written to disk and
 * nothing is kept in memory past the response.
 */

import { transcribe, SarvamError } from "@/lib/sarvam";
import { checkLimit, visitorOf, tooMany, bad, MAX_AUDIO_BYTES } from "@/lib/guard";
import { getLanguage } from "@invariant/config";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limit = checkLimit(visitorOf(req));
  if (!limit.ok) return tooMany(limit.retryAfter);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("expected multipart form data");
  }

  const file = form.get("audio");
  if (!(file instanceof Blob)) return bad("no audio");
  if (file.size === 0) return bad("empty clip");
  if (file.size > MAX_AUDIO_BYTES) return bad("clip too large");

  const lang = String(form.get("lang") ?? "hi-IN");
  if (!getLanguage(lang)) return bad(`unknown language ${lang}`);

  try {
    const result = await transcribe(file, lang);
    return Response.json(result);
  } catch (err) {
    const status = err instanceof SarvamError ? err.status : 502;
    return Response.json(
      { error: status === 429 ? "rate_limit" : "sarvam", message: "Could not hear that." },
      { status },
    );
  }
}
