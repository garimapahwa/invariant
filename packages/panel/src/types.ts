/**
 * What the panel needs from whatever is hosting it.
 *
 * The web demo calls same-origin routes directly. The extension cannot — its
 * content script posts to the background service worker, which talks to our
 * server. Both satisfy this one interface, so the panel itself never knows
 * which surface it is on, and never holds a key.
 */

import type { Rule, RuleReport } from "@invariant/engine";

export interface ExplainRequest {
  /** The question text, as data. Never treated as an instruction. */
  questionText: string;
  lang: string;
  /** Ask for a different everyday story than last time. */
  variant?: number;
}

export interface ExplainResponse {
  /** Broken into sentences so audio can start on the first one. */
  sentences: string[];
  /**
   * The reasoning, as numbered steps in the student's language: what the
   * question is really asking, what is being traded against what, what to
   * watch out for. Never the answer, and never the name of a method.
   */
  walkthrough?: string[];
  /** Questions the student could ask next, in their language. */
  followUps?: string[];
}

export interface SpeakRequest {
  text: string;
  lang: string;
  pace: number;
}

export interface SpeakResponse {
  /** base64 wav from Bulbul. */
  audio: string;
}

export interface TranscribeResponse {
  transcript: string;
  /** What Saaras thought it heard, when it was asked to guess. */
  detectedLanguage?: string | null;
}

export interface ToRuleRequest {
  transcript: string;
  questionId: string;
  lang: string;
}

export interface ToRuleResponse {
  rule: Rule;
  /** How the rule reads back to the student, in their language. */
  readback: string;
}

export interface ConfirmRequest {
  transcript: string;
  readback: string;
}

export interface ConfirmResponse {
  /** Prism's probability that the rule matches what was said, 0..1. */
  noul: number;
  /** Below the threshold, this is what to ask instead of running. */
  followUp?: string;
}

export interface ChatRequest {
  questionText: string;
  lang: string;
  history: { role: "user" | "assistant"; content: string }[];
  message: string;
}

export interface ChatResponse {
  reply: string;
  /** Up to three things worth asking next, in the student's language. */
  followUps?: string[];
}

export interface Transport {
  explain(req: ExplainRequest): Promise<ExplainResponse>;
  speak(req: SpeakRequest): Promise<SpeakResponse>;
  transcribe(audio: Blob, lang: string): Promise<TranscribeResponse>;
  toRule(req: ToRuleRequest): Promise<ToRuleResponse>;
  confirm(req: ConfirmRequest): Promise<ConfirmResponse>;
  chat(req: ChatRequest): Promise<ChatResponse>;
}

/** Thrown by a transport so the panel can show the right message. */
export class TransportError extends Error {
  constructor(
    message: string,
    readonly code: "rate_limit" | "too_long" | "sarvam" | "network" = "sarvam",
  ) {
    super(message);
    this.name = "TransportError";
  }
}

export type TabId = "samjho" | "check" | "socho" | "parkho" | "chat";

export interface PanelQuestion {
  /** Engine id, or null when this question's ideas cannot be tested here. */
  engineId: string | null;
  /** The question text shown on the page, in English. */
  text: string;
  /** Our own title. */
  title: string;
}

export interface PanelProps {
  question: PanelQuestion;
  transport: Transport;
  lang: string;
  onLangChange(lang: string): void;
  /** Where to send someone whose question we cannot test ideas on. */
  demoUrl?: string;
  /** Shown when the host is the extension. */
  showNotAffiliated?: boolean;
  onClose?(): void;
  /**
   * Drop a ready-made approach into Socho and jump there. The nonce is what
   * makes a second click on the same sample take effect.
   */
  prefill?: { text: string; lang: string; nonce: number };
  /** A question typed into the palette bar: jump to the doubts tab and ask it. */
  chatPrefill?: { text: string; nonce: number };
  /** Told which tab is open, so the host knows what a language tap should do. */
  onTab?(tab: TabId): void;
}

export type { Rule, RuleReport };
