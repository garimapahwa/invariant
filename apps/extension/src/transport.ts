/**
 * The extension's transport: everything goes through the service worker.
 *
 * Same interface as the web demo's, so the panel is identical on both.
 */

import { TransportError } from "@invariant/panel";
import type {
  ChatRequest,
  ChatResponse,
  ConfirmRequest,
  ConfirmResponse,
  ExplainRequest,
  ExplainResponse,
  SpeakRequest,
  SpeakResponse,
  ToRuleRequest,
  ToRuleResponse,
  TranscribeResponse,
  Transport,
} from "@invariant/panel";

interface Reply {
  ok: boolean;
  data?: unknown;
  error?: { code: string; message: string };
}

function send<T>(message: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (reply: Reply | undefined) => {
      if (chrome.runtime.lastError) {
        reject(new TransportError(chrome.runtime.lastError.message ?? "extension error", "network"));
        return;
      }
      if (!reply) {
        reject(new TransportError("no reply from the extension", "network"));
        return;
      }
      if (!reply.ok) {
        const code = reply.error?.code === "rate_limit" ? "rate_limit" : "sarvam";
        reject(new TransportError(reply.error?.message ?? "request failed", code));
        return;
      }
      resolve(reply.data as T);
    });
  });
}

async function toBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  // Chunked so a long clip cannot blow the argument limit.
  for (let i = 0; i < buf.length; i += 0x8000) {
    bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export function createExtensionTransport(): Transport {
  return {
    explain: (req: ExplainRequest) =>
      send<ExplainResponse>({ kind: "json", path: "/api/explain", body: req }),

    speak: (req: SpeakRequest) =>
      send<SpeakResponse>({ kind: "json", path: "/api/speak", body: req }),

    async transcribe(audio: Blob, lang: string): Promise<TranscribeResponse> {
      return send<TranscribeResponse>({
        kind: "audio",
        path: "/api/transcribe",
        audio: { data: await toBase64(audio), mime: audio.type || "audio/webm", lang },
      });
    },

    toRule: (req: ToRuleRequest) =>
      send<ToRuleResponse>({ kind: "json", path: "/api/rule", body: req }),

    confirm: (req: ConfirmRequest) =>
      send<ConfirmResponse>({ kind: "json", path: "/api/confirm", body: req }),

    chat: (req: ChatRequest) => send<ChatResponse>({ kind: "json", path: "/api/chat", body: req }),
  };
}
