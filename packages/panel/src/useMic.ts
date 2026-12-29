/**
 * Press-to-talk.
 *
 * The microphone is only ever asked for inside `start()`, which only runs on a
 * press. Nothing listens in the background, and the tracks are stopped the
 * moment recording ends, so the browser's recording indicator goes out rather
 * than staying lit over somebody's problem page.
 *
 * The clip never touches disk. It goes straight to the transport, which hands
 * it to our server, which hands it to Saaras and keeps nothing.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { SARVAM } from "@invariant/config";
import type { Transport } from "./types";
import { TransportError } from "./types";

export type MicState = "idle" | "recording" | "working";

export interface Mic {
  state: MicState;
  /** Set when the last attempt failed; one of the panel's own string keys. */
  error: "error.mic" | "error.tooLong" | "error.rateLimit" | "error.sarvam" | null;
  start(): Promise<void>;
  /** End the clip and send it. */
  stop(): void;
  /** End the clip and throw it away. */
  cancel(): void;
}

export function useMic(
  transport: Transport,
  lang: string,
  onTranscript: (text: string) => void,
): Mic {
  const [state, setState] = useState<MicState>("idle");
  const [error, setError] = useState<Mic["error"]>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startedAtRef = useRef(0);
  /** The press being held right now, or 0. Every press gets its own number. */
  const heldRef = useRef(0);
  const pressRef = useRef(0);

  // Read inside the recorder callbacks, which outlive the render that made them.
  const langRef = useRef(lang);
  langRef.current = lang;
  const handlerRef = useRef(onTranscript);
  handlerRef.current = onTranscript;

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    setError(null);
    const press = ++pressRef.current;
    heldRef.current = press;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // The first press brings up the browser's own question, and the student
      // lets go of the button to answer it. Recording now would have nobody
      // holding it and nothing to end it, so close the mic and wait for the
      // next press.
      if (heldRef.current !== press) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      streamRef.current = stream;
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      rec.onstop = async () => {
        stopTracks();
        const seconds = (Date.now() - startedAtRef.current) / 1000;
        if (seconds > SARVAM.stt.maxClipSeconds) {
          setError("error.tooLong");
          setState("idle");
          return;
        }
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blob.size === 0) {
          setState("idle");
          return;
        }
        setState("working");
        try {
          const res = await transport.transcribe(blob, langRef.current);
          handlerRef.current(res.transcript);
        } catch (err) {
          setError(
            err instanceof TransportError && err.code === "rate_limit"
              ? "error.rateLimit"
              : "error.sarvam",
          );
        } finally {
          setState("idle");
        }
      };

      startedAtRef.current = Date.now();
      rec.start();
      recorderRef.current = rec;
      setState("recording");
    } catch {
      // Denied, or no microphone at all. Both read the same to the student.
      heldRef.current = 0;
      setError("error.mic");
      setState("idle");
    }
  }, [stopTracks, transport]);

  const stop = useCallback(() => {
    // Also called when the pointer merely leaves the button, so do nothing
    // unless a press is really being held.
    if (heldRef.current === 0) return;
    heldRef.current = 0;
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && rec.state !== "inactive") rec.stop();
    else {
      stopTracks();
      setState("idle");
    }
  }, [stopTracks]);

  const cancel = useCallback(() => {
    heldRef.current = 0;
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (!rec) return;
    rec.onstop = null;
    if (rec.state !== "inactive") rec.stop();
    stopTracks();
    setState("idle");
  }, [stopTracks]);

  // Changing tab mid-sentence drops the clip and lets go of the microphone, so
  // its light never stays on over somebody's page.
  useEffect(() => cancel, [cancel]);

  return { state, error, start, stop, cancel };
}
