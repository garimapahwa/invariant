/**
 * The service worker.
 *
 * Every request to our server goes through here. The content script never
 * talks to the network directly, so the page it is injected into cannot see or
 * reach our endpoints, and no key is ever anywhere near the browser — the key
 * lives on our server and nowhere else.
 *
 * Nothing is stored. The question text passes through on its way to the server
 * and is gone the moment the response is returned.
 */

/**
 * Where our routes live. Swapped at build time for a local server.
 *
 * Deliberately a literal, and deliberately NOT imported from @invariant/config,
 * even though `PRODUCT.site` holds the same value.
 *
 * The moment both entries import that module, Rollup hoists it into a shared
 * chunk and content.js begins with `import ... from "./invariant.config.js"`.
 * The service worker is fine with that — the manifest declares it
 * `"type": "module"` — but Chrome injects a content script as a CLASSIC script,
 * so the import throws and the extension silently does nothing on the page. It
 * loads, it shows no error, and ⌘K does not work.
 *
 * So this value is kept in three places by hand: here, `PRODUCT.site`, and
 * `host_permissions` in manifest.json. PRODUCT.site is the canonical one.
 * Change all three or none.
 */
const SERVER = (import.meta.env?.VITE_INVARIANT_SERVER as string | undefined)
  ?? "https://invariant-gamma.vercel.app";

type Payload = Record<string, unknown>;

interface Request {
  kind: "json" | "audio";
  path: string;
  body?: Payload;
  /** base64 for the audio upload, since a Blob cannot cross the message port. */
  audio?: { data: string; mime: string; lang: string };
}

interface Reply {
  ok: boolean;
  data?: unknown;
  error?: { code: string; message: string };
}

async function forwardJson(path: string, body: Payload): Promise<Reply> {
  const res = await fetch(SERVER + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return await shape(res);
}

async function forwardAudio(path: string, audio: NonNullable<Request["audio"]>): Promise<Reply> {
  const bin = atob(audio.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const form = new FormData();
  form.append("audio", new Blob([bytes], { type: audio.mime }), "clip.webm");
  form.append("lang", audio.lang);

  const res = await fetch(SERVER + path, { method: "POST", body: form });
  return await shape(res);
}

async function shape(res: Response): Promise<Reply> {
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* keep raw */
  }

  if (res.ok) return { ok: true, data: json };

  const body = (json ?? {}) as { error?: string; message?: string };
  return {
    ok: false,
    error: {
      code: res.status === 429 || body.error === "rate_limit" ? "rate_limit" : "sarvam",
      message: body.message ?? `request failed (${res.status})`,
    },
  };
}

chrome.runtime.onMessage.addListener((msg: Request, _sender, sendResponse) => {
  // Only our own paths; a compromised content script cannot aim this anywhere.
  const allowed = ["/api/explain", "/api/speak", "/api/transcribe", "/api/rule", "/api/confirm", "/api/chat"];
  if (!allowed.includes(msg.path)) {
    sendResponse({ ok: false, error: { code: "sarvam", message: "unknown path" } });
    return false;
  }

  const work = msg.kind === "audio" && msg.audio
    ? forwardAudio(msg.path, msg.audio)
    : forwardJson(msg.path, msg.body ?? {});

  work
    .then(sendResponse)
    .catch((err: unknown) =>
      sendResponse({
        ok: false,
        error: {
          code: "network",
          message: err instanceof Error ? err.message : "could not reach the server",
        },
      }),
    );

  // Keep the port open for the async reply.
  return true;
});
