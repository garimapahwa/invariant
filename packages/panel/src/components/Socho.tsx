/**
 * Socho — the student's own plan.
 *
 * Speak it or type it. What came back is shown as an editable transcript, so a
 * mis-heard word can be fixed before it becomes a rule. The rule is then read
 * back in plain words and nothing runs until the student says yes.
 *
 * Prism is asked whether the rule really matches what was said. Below the
 * threshold we ask a follow-up instead of running something they did not mean.
 *
 * A student can also say the same idea again in another language. Two
 * transcripts, one rule card — or, if they disagree, both rules and a question.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { SARVAM, getLanguage, LANGUAGES } from "@invariant/config";
import type { Rule } from "@invariant/engine";
import type { T } from "../strings/index";
import type { Transport } from "../types";
import { TransportError } from "../types";

interface Attempt {
  lang: string;
  transcript: string;
  rule: Rule;
  readback: string;
  noul: number | null;
}

function sameRule(a: Rule, b: Rule): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "sort" && b.kind === "sort") {
    return a.key === b.key && a.direction === b.direction;
  }
  return true;
}

export function Socho({
  transport,
  engineId,
  lang,
  onConfirmed,
  prefill,
  t,
}: {
  transport: Transport;
  engineId: string;
  lang: string;
  onConfirmed(rule: Rule, readback: string): void;
  prefill?: { text: string; lang: string; nonce: number };
  t: T;
}) {
  const [transcript, setTranscript] = useState("");
  const [typed, setTyped] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [second, setSecond] = useState<Attempt | null>(null);
  const [secondLang, setSecondLang] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startedAtRef = useRef(0);

  const activeLang = secondLang ?? lang;

  // A sample answer from the demo page: drop it in, clear any old result, and
  // let the student press the button themselves rather than running for them.
  useEffect(() => {
    if (!prefill) return;
    setAttempt(null);
    setSecond(null);
    setSecondLang(null);
    setTranscript("");
    setTyped(prefill.text);
  }, [prefill]);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }, []);

  /** The mic is only ever asked for here, on a press. */
  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
          setError(t("error.tooLong"));
          return;
        }
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        if (blob.size === 0) return;
        setBusy(true);
        try {
          const res = await transport.transcribe(blob, activeLang);
          setTranscript(res.transcript);
        } catch (err) {
          setError(
            err instanceof TransportError && err.code === "rate_limit"
              ? t("error.rateLimit")
              : t("error.sarvam"),
          );
        } finally {
          setBusy(false);
        }
      };
      startedAtRef.current = Date.now();
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      setError(t("error.mic"));
    }
  }, [activeLang, stopTracks, t, transport]);

  const stopRecording = useCallback(() => {
    setRecording(false);
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec && rec.state !== "inactive") rec.stop();
    else stopTracks();
  }, [stopTracks]);

  /** Turn whatever is in the transcript into a rule, then ask Prism about it. */
  const makeRule = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setBusy(true);
      setError(null);
      try {
        const { rule, readback } = await transport.toRule({
          transcript: text,
          questionId: engineId,
          lang: activeLang,
        });

        let noul: number | null = null;
        if (rule.kind === "sort" || rule.kind === "try_all") {
          try {
            const c = await transport.confirm({ transcript: text, readback });
            noul = c.noul;
          } catch {
            noul = null; // Prism being down must not block the student
          }
        }

        const a: Attempt = { lang: activeLang, transcript: text, rule, readback, noul };
        if (secondLang) setSecond(a);
        else setAttempt(a);
      } catch (err) {
        setError(
          err instanceof TransportError && err.code === "rate_limit"
            ? t("error.rateLimit")
            : t("error.sarvam"),
        );
      } finally {
        setBusy(false);
      }
    },
    [activeLang, engineId, secondLang, t, transport],
  );

  const current = second ?? attempt;
  const bothAgree = attempt && second ? sameRule(attempt.rule, second.rule) : null;
  const lowConfidence = current?.noul !== null && current?.noul !== undefined && current.noul < SARVAM.prism.threshold;

  const reset = () => {
    setAttempt(null);
    setSecond(null);
    setSecondLang(null);
    setTranscript("");
    setTyped("");
  };

  return (
    <div>
      <p className="inv-lead">{t("socho.lead")}</p>
      {error && <div className="inv-error">{error}</div>}

      {!current && (
        <>
          <button
            type="button"
            className="inv-btn inv-mic"
            data-recording={recording ? "true" : "false"}
            disabled={busy}
            onPointerDown={() => void startRecording()}
            onPointerUp={stopRecording}
            onPointerLeave={() => recording && stopRecording()}
          >
            {recording ? t("socho.release") : busy ? t("socho.thinking") : t("socho.hold")}
          </button>

          {transcript && (
            <div style={{ marginTop: 14 }}>
              <p className="inv-lead" style={{ marginBottom: 6 }}>
                {t("socho.heard")}
              </p>
              <textarea
                className="inv-textarea"
                value={transcript}
                lang={activeLang}
                dir={getLanguage(activeLang)?.dir ?? "ltr"}
                onChange={(e) => setTranscript(e.target.value)}
              />
              <div className="inv-btn-row" style={{ marginTop: 9 }}>
                <button
                  type="button"
                  className="inv-btn inv-btn-primary"
                  disabled={busy}
                  onClick={() => void makeRule(transcript)}
                >
                  {busy ? t("socho.thinking") : t("check.submit")}
                </button>
              </div>
            </div>
          )}

          <p className="inv-lead" style={{ margin: "18px 0 6px" }}>
            {t("socho.type")}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void makeRule(typed);
            }}
          >
            <textarea
              className="inv-textarea"
              value={typed}
              lang={activeLang}
              dir={getLanguage(activeLang)?.dir ?? "ltr"}
              placeholder={t("socho.typePlaceholder")}
              onChange={(e) => setTyped(e.target.value)}
            />
            <div className="inv-btn-row" style={{ marginTop: 9 }}>
              <button
                type="submit"
                className="inv-btn inv-btn-primary"
                disabled={busy || typed.trim() === ""}
              >
                {busy ? t("socho.thinking") : t("check.submit")}
              </button>
            </div>
          </form>
        </>
      )}

      {current && (
        <>
          {attempt && second && (
            <div className="inv-transcripts">
              {[attempt, second].map((a, i) => (
                <div key={i} className="inv-card">
                  <div className="inv-transcript-tag">
                    {getLanguage(a.lang)?.endonym ?? a.lang}
                  </div>
                  <div lang={a.lang} dir={getLanguage(a.lang)?.dir ?? "ltr"}>
                    {a.transcript}
                  </div>
                </div>
              ))}
              <p className="inv-lead" style={{ margin: 0 }}>
                {bothAgree ? t("socho.sameRule") : t("socho.differentRule")}
              </p>
            </div>
          )}

          {current.rule.kind === "unclear" && (
            <div className="inv-card">
              <p style={{ margin: 0 }}>{t("socho.unclear")}</p>
              <p style={{ margin: "7px 0 0", color: "var(--marigold)" }}>
                {current.rule.question}
              </p>
            </div>
          )}

          {current.rule.kind === "unsupported" && (
            <div className="inv-card">
              <p style={{ margin: 0 }}>{t("socho.unsupported")}</p>
            </div>
          )}

          {(current.rule.kind === "sort" || current.rule.kind === "try_all") && (
            <div className="inv-rule-card">
              <div style={{ color: "var(--text-dim)", fontSize: 12 }}>{t("socho.confirmLead")}</div>
              <b lang={current.lang} dir={getLanguage(current.lang)?.dir ?? "ltr"}>
                {current.readback}
              </b>
              <div style={{ color: "var(--text-dim)", fontSize: 12, marginTop: 2 }}>
                {t("socho.confirmTail")}
              </div>
              {lowConfidence && (
                <p className="inv-note" style={{ color: "var(--marigold)" }}>
                  {t("socho.unclear")}
                </p>
              )}
            </div>
          )}

          <div className="inv-btn-row">
            {(current.rule.kind === "sort" || current.rule.kind === "try_all") && (
              <button
                type="button"
                className="inv-btn inv-btn-primary"
                onClick={() => onConfirmed(current.rule, current.readback)}
              >
                {t("socho.yes")}
              </button>
            )}
            <button type="button" className="inv-btn" onClick={reset}>
              {t("socho.no")}
            </button>
          </div>

          {!second && (
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <p className="inv-lead" style={{ marginBottom: 7 }}>
                {t("socho.otherLanguage")}
              </p>
              <div className="inv-btn-row">
                {LANGUAGES.filter((l) => l.voice && l.code !== lang)
                  .slice(0, 4)
                  .map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      className="inv-btn"
                      onClick={() => {
                        setSecondLang(l.code);
                        setTranscript("");
                        setTyped("");
                      }}
                    >
                      {l.endonym}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </>
      )}

      {secondLang && !second && (
        <div className="inv-card" style={{ marginTop: 12 }}>
          <div className="inv-transcript-tag">{getLanguage(secondLang)?.endonym}</div>
          <textarea
            className="inv-textarea"
            value={typed}
            lang={secondLang}
            dir={getLanguage(secondLang)?.dir ?? "ltr"}
            placeholder={t("socho.typePlaceholder")}
            onChange={(e) => setTyped(e.target.value)}
          />
          <div className="inv-btn-row" style={{ marginTop: 9 }}>
            <button
              type="button"
              className="inv-btn inv-btn-primary"
              disabled={busy || typed.trim() === ""}
              onClick={() => void makeRule(typed)}
            >
              {busy ? t("socho.thinking") : t("check.submit")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
