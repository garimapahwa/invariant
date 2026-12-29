"use client";

/**
 * The web demo's transport: same-origin calls to our own routes.
 *
 * The extension has its own version that goes through the background service
 * worker. Both satisfy the same interface, so the panel never knows which
 * surface it is running on.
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

async function post<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new TransportError("could not reach the server", "network");
  }
  return unwrap<T>(res);
}

async function unwrap<T>(res: Response): Promise<T> {
  if (res.ok) return (await res.json()) as T;

  let code: TransportError["code"] = "sarvam";
  let message = `request failed (${res.status})`;
  try {
    const body = (await res.json()) as { error?: string; message?: string };
    if (body.error === "rate_limit") code = "rate_limit";
    if (body.message) message = body.message;
  } catch {
    /* keep the default */
  }
  if (res.status === 429) code = "rate_limit";
  throw new TransportError(message, code);
}

export function createWebTransport(questionId?: string): Transport {
  return {
    explain: (req: ExplainRequest) =>
      post<ExplainResponse>("/api/explain", { ...req, questionId }),

    speak: (req: SpeakRequest) => post<SpeakResponse>("/api/speak", req),

    async transcribe(audio: Blob, lang: string): Promise<TranscribeResponse> {
      const form = new FormData();
      form.append("audio", audio, "clip.webm");
      form.append("lang", lang);
      let res: Response;
      try {
        res = await fetch("/api/transcribe", { method: "POST", body: form });
      } catch {
        throw new TransportError("could not reach the server", "network");
      }
      return unwrap<TranscribeResponse>(res);
    },

    toRule: (req: ToRuleRequest) => post<ToRuleResponse>("/api/rule", req),
    confirm: (req: ConfirmRequest) => post<ConfirmResponse>("/api/confirm", req),
    chat: (req: ChatRequest) => post<ChatResponse>("/api/chat", req),
  };
}
