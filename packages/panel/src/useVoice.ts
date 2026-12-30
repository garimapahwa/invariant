/**
 * The voice.
 *
 * Sentences are fetched as one list, then spoken one at a time: the first
 * sentence is requested and played while the next is already being fetched, so
 * sound starts without waiting for the whole explanation. The current sentence
 * index is published so the panel can highlight it.
 *
 * Audio is cached per (language, sentence) for the life of the page, so replay
 * and re-reads cost nothing. Pace is applied as playbackRate rather than by
 * re-requesting at a different Bulbul `pace` — instant, and it does not spend
 * credit every time someone taps "slower".
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { getLanguage } from "@invariant/config";
import { TransportError, type Transport } from "./types";

/** Too many requests is not the same as Sarvam being down, so say which. */
function reasonFor(err: unknown, otherwise: string): string {
  if (err instanceof TransportError && err.code === "rate_limit") return "rate_limit";
  return err instanceof Error ? err.message : otherwise;
}

export type VoiceState = "idle" | "loading" | "speaking" | "paused" | "error";

export interface Voice {
  state: VoiceState;
  sentences: string[];
  /**
   * The reasoning behind the worked example, in the student's language. Shown,
   * never spoken: it is there to be read slowly and gone back over.
   */
  walkthrough: string[];
  /** Questions the student could ask next, in their language. */
  followUps: string[];
  /** Which sentence is being spoken, -1 when none. */
  current: number;
  pace: number;
  error: string | null;
  /** Fetch a retelling and start speaking it. */
  start(variant?: number): Promise<void>;
  pause(): void;
  resume(): void;
  replay(): void;
  stop(): void;
  slower(): void;
  faster(): void;
  /** Wake the sound up. Call it inside a tap: Safari only allows it there. */
  unlock(): void;
}

const MIN_PACE = 0.6;
const MAX_PACE = 1.6;
const STEP = 0.15;

export function useVoice(
  transport: Transport,
  questionText: string,
  lang: string,
  onError?: (message: string) => void,
): Voice {
  const [state, setState] = useState<VoiceState>("idle");
  const [sentences, setSentences] = useState<string[]>([]);
  const [walkthrough, setWalkthrough] = useState<string[]>([]);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [current, setCurrent] = useState(-1);
  const [pace, setPace] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const cacheRef = useRef(new Map<string, string>());
  /** Bumped on every stop/restart so a late fetch cannot resurrect old audio. */
  const runRef = useRef(0);
  const paceRef = useRef(1);
  const variantRef = useRef(0);
  /** Which language and question the sentences on screen belong to. */
  const haveRef = useRef("");

  paceRef.current = pace;

  const getCtx = useCallback((): AudioContext => {
    if (!ctxRef.current || ctxRef.current.state === "closed") {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctxRef.current = new Ctor();
    }
    return ctxRef.current;
  }, []);

  const unlock = useCallback(() => {
    const ctx = getCtx();
    if (ctx.state !== "running") void ctx.resume().catch(() => undefined);
  }, [getCtx]);

  const killSource = useCallback(() => {
    const s = sourceRef.current;
    sourceRef.current = null;
    if (!s) return;
    s.onended = null;
    try {
      s.stop();
    } catch {
      /* already finished */
    }
  }, []);

  const stop = useCallback(() => {
    runRef.current++;
    killSource();
    const ctx = ctxRef.current;
    if (ctx && ctx.state === "suspended") void ctx.resume();
    setState("idle");
    setCurrent(-1);
  }, [killSource]);

  // Never let audio outlive the panel or a language change.
  useEffect(() => {
    return () => {
      runRef.current++;
      killSource();
      void ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
    };
  }, [killSource]);

  useEffect(() => {
    stop();
    setSentences([]);
    setWalkthrough([]);
    setFollowUps([]);
    setError(null);
    haveRef.current = "";
    cacheRef.current.clear();
  }, [lang, questionText, stop]);

  const fetchAudio = useCallback(
    async (text: string): Promise<string> => {
      const key = `${lang}|${text}`;
      const hit = cacheRef.current.get(key);
      if (hit) return hit;
      const { audio } = await transport.speak({ text, lang, pace: 1 });
      cacheRef.current.set(key, audio);
      return audio;
    },
    [transport, lang],
  );

  const decode = useCallback(
    async (b64: string): Promise<AudioBuffer> => {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return await getCtx().decodeAudioData(bytes.buffer);
    },
    [getCtx],
  );

  /** Play from `from` to the end, prefetching one sentence ahead. */
  const playFrom = useCallback(
    async (list: string[], from: number, run: number) => {
      const ctx = getCtx();
      if (ctx.state !== "running") {
        // A phone that will not allow sound yet never settles this promise, and
        // the button would say "reading it out" for ever. Give it a second,
        // then leave the words on screen with Replay under them.
        const waited = new Promise<void>((r) => setTimeout(r, 1000));
        await Promise.race([ctx.resume().catch(() => undefined), waited]);
        if (run !== runRef.current) return;
        if ((ctx.state as string) !== "running") {
          setState("idle");
          return;
        }
      }

      // Warm the first one, then keep one in flight ahead of the voice.
      let nextPromise: Promise<string | null> | null = list[from]
        ? fetchAudio(list[from] as string)
        : null;

      for (let i = from; i < list.length; i++) {
        if (run !== runRef.current) return;

        let b64: string;
        try {
          // A failed prefetch gets one more try here, rather than silently
          // skipping a sentence the student needed to hear.
          b64 = (await nextPromise) ?? (await fetchAudio(list[i] as string));
        } catch (err) {
          if (run !== runRef.current) return;
          const msg = reasonFor(err, "could not reach the voice");
          setError(msg);
          setState("error");
          onError?.(msg);
          return;
        }
        if (run !== runRef.current) return;

        const ahead = list[i + 1];
        nextPromise = ahead ? fetchAudio(ahead).catch(() => null) : null;

        let buffer: AudioBuffer;
        try {
          buffer = await decode(b64);
        } catch {
          continue; // a sentence we cannot decode is skipped, not fatal
        }
        if (run !== runRef.current) return;

        setCurrent(i);
        setState("speaking");

        await new Promise<void>((resolve) => {
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.playbackRate.value = paceRef.current;
          src.connect(ctx.destination);
          src.onended = () => {
            if (sourceRef.current === src) sourceRef.current = null;
            resolve();
          };
          sourceRef.current = src;
          src.start();
        });

        if (run !== runRef.current) return;
      }

      if (run === runRef.current) {
        setState("idle");
        setCurrent(-1);
      }
    },
    [decode, fetchAudio, getCtx, onError],
  );

  const start = useCallback(
    async (variant?: number) => {
      runRef.current++;
      const run = runRef.current;
      killSource();
      setError(null);
      setState("loading");
      setCurrent(-1);

      if (variant !== undefined) variantRef.current = variant;

      // Never the last language's sentences read out in this one's voice.
      const key = `${lang}|${questionText}`;
      let list = haveRef.current === key ? sentences : [];
      // A new variant means a different story, so the old sentences go.
      if (list.length === 0 || variant !== undefined) {
        try {
          const res = await transport.explain({
            questionText,
            lang,
            variant: variantRef.current,
          });
          if (run !== runRef.current) return;
          list = res.sentences.filter((s) => s.trim().length > 0);
          setSentences(list);
          haveRef.current = key;
          setWalkthrough(res.walkthrough ?? []);
          setFollowUps(res.followUps ?? []);
          cacheRef.current.clear();
        } catch (err) {
          if (run !== runRef.current) return;
          const msg = reasonFor(err, "could not reach the explainer");
          setError(msg);
          setState("error");
          onError?.(msg);
          return;
        }
      }

      if (list.length === 0) {
        setState("idle");
        return;
      }

      // Twelve of the 23 languages have no voice yet. Asking Bulbul for one is
      // a guaranteed 400, and the panel would show "Sarvam did not answer",
      // which is both wrong and alarming — the retelling is sitting right
      // there. Show it and stop, rather than reporting a failure.
      if (!getLanguage(lang)?.voice) {
        setState("idle");
        setCurrent(-1);
        return;
      }

      await playFrom(list, 0, run);
    },
    [killSource, lang, onError, playFrom, questionText, sentences, transport],
  );

  const pause = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx || ctx.state !== "running") return;
    void ctx.suspend();
    setState("paused");
  }, []);

  const resume = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx || ctx.state !== "suspended") return;
    void ctx.resume();
    setState("speaking");
  }, []);

  const replay = useCallback(() => {
    if (sentences.length === 0) return;
    runRef.current++;
    const run = runRef.current;
    killSource();
    const ctx = ctxRef.current;
    if (ctx && ctx.state === "suspended") void ctx.resume();
    void playFrom(sentences, 0, run);
  }, [killSource, playFrom, sentences]);

  /** Takes effect on the next sentence — the one in flight keeps its rate. */
  const nudge = useCallback((delta: number) => {
    setPace((p) => {
      const next = Math.min(MAX_PACE, Math.max(MIN_PACE, Math.round((p + delta) * 100) / 100));
      paceRef.current = next;
      if (sourceRef.current) sourceRef.current.playbackRate.value = next;
      return next;
    });
  }, []);

  const slower = useCallback(() => nudge(-STEP), [nudge]);
  const faster = useCallback(() => nudge(STEP), [nudge]);

  return {
    state,
    sentences,
    walkthrough,
    followUps,
    current,
    pace,
    error,
    start,
    pause,
    resume,
    replay,
    stop,
    slower,
    faster,
    unlock,
  };
}
