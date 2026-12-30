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
import { SARVAM, getLanguage, htmlLang, LANGUAGES } from "@invariant/config";
import type { Rule } from "@invariant/engine";
import { keepPairs, type StringKey, type T } from "../strings/index";
import { ruleWords } from "../engineText";
import type { Transport } from "../types";
import { useMic } from "../useMic";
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
  onConfirmed(rule: Rule, said: { text: string; lang: string }): void;
  prefill?: { text: string; lang: string; nonce: number };
  t: T;
}) {
  const [transcript, setTranscript] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<StringKey | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [second, setSecond] = useState<Attempt | null>(null);
  const [secondLang, setSecondLang] = useState<string | null>(null);

  const activeLang = secondLang ?? lang;

  // The rule is read back from our own lines, so it changes with the language. A
  // question back was written once, in the old one, so it goes. What they typed
  // is still in the box, ready to send again.
  const langRef = useRef(lang);
  useEffect(() => {
    if (langRef.current === lang) return;
    langRef.current = lang;
    setError(null);
    setAttempt((a) => (a?.rule.kind === "unclear" ? null : a));
    setSecond((a) => (a?.rule.kind === "unclear" ? null : a));
  }, [lang]);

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

  /** The mic is only ever asked for on a press. See useMic. */
  const mic = useMic(transport, activeLang, (text) => {
    if (secondLang) setTyped(text);
    else setTranscript(text);
    // Saaras heard nothing. Say so, rather than leaving the panel unchanged.
    if (!text.trim()) setError("socho.unclear");
  });
  const recording = mic.state === "recording";
  const waiting = busy || mic.state === "working";

  /** Turn whatever is in the transcript into a rule, then ask Prism about it. */
  const makeRule = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setBusy(true);
      setError(null);
      try {
        const read = (at: string) =>
          transport.toRule({ transcript: text, questionId: engineId, lang: at });
        let at = activeLang;
        let { rule, readback } = await read(at);
        // Asked something back in a language they have since left.
        if (rule.kind === "unclear" && !secondLang && langRef.current !== at) {
          at = langRef.current;
          ({ rule, readback } = await read(at));
        }

        let noul: number | null = null;
        if (rule.kind === "sort" || rule.kind === "try_all") {
          try {
            const heard = ruleWords(engineId, rule, at, { text: readback, lang: at });
            const c = await transport.confirm({ transcript: text, readback: heard });
            noul = c.noul;
          } catch {
            noul = null; // Prism being down must not block the student
          }
        }

        const a: Attempt = { lang: at, transcript: text, rule, readback, noul };
        if (secondLang) setSecond(a);
        else setAttempt(a);
      } catch (err) {
        setError(
          err instanceof TransportError && err.code === "rate_limit"
            ? "error.rateLimit"
            : "error.sarvam",
        );
      } finally {
        setBusy(false);
      }
    },
    [activeLang, engineId, secondLang, transport],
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

  const holdToSpeak = (
    <button
      type="button"
      className="inv-btn inv-mic"
      data-recording={recording ? "true" : "false"}
      disabled={waiting}
      onPointerDown={() => {
        setError(null);
        void mic.start();
      }}
      onPointerUp={mic.stop}
      onPointerLeave={mic.stop}
      onPointerCancel={mic.stop}
    >
      {recording ? t("socho.release") : waiting ? t("socho.thinking") : t("socho.hold")}
    </button>
  );

  return (
    <div>
      <p className="inv-lead">{t("socho.lead")}</p>
      {(mic.error || error) && <div className="inv-error">{t(mic.error ?? error ?? "error.sarvam")}</div>}

      {!current && (
        <>
          {holdToSpeak}

          {transcript && (
            <div style={{ marginTop: 14 }}>
              <p className="inv-lead" style={{ marginBottom: 6 }}>
                {t("socho.heard")}
              </p>
              <textarea
                className="inv-textarea"
                value={transcript}
                lang={htmlLang(activeLang)}
                dir={getLanguage(activeLang)?.dir ?? "ltr"}
                onChange={(e) => setTranscript(e.target.value)}
              />
              <div className="inv-btn-row" style={{ marginTop: 9 }}>
                <button
                  type="button"
                  className="inv-btn inv-btn-primary"
                  disabled={waiting}
                  onClick={() => void makeRule(transcript)}
                >
                  {waiting ? t("socho.thinking") : t("check.submit")}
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
              lang={htmlLang(activeLang)}
              dir={getLanguage(activeLang)?.dir ?? "ltr"}
              placeholder={t("socho.typePlaceholder")}
              onChange={(e) => setTyped(e.target.value)}
            />
            <div className="inv-btn-row" style={{ marginTop: 9 }}>
              <button
                type="submit"
                className="inv-btn inv-btn-primary"
                disabled={waiting || typed.trim() === ""}
              >
                {waiting ? t("socho.thinking") : t("check.submit")}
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
                  <div lang={htmlLang(a.lang)} dir={getLanguage(a.lang)?.dir ?? "ltr"}>
                    {keepPairs(a.transcript)}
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
                {keepPairs(current.rule.question)}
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
              <b lang={htmlLang(lang)} dir="auto">
                {keepPairs(
                  ruleWords(engineId, current.rule, lang, {
                    text: current.readback,
                    lang: current.lang,
                  }),
                )}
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

          <div className="inv-btn-row" style={{ marginTop: 12 }}>
            {(current.rule.kind === "sort" || current.rule.kind === "try_all") && (
              <button
                type="button"
                className="inv-btn inv-btn-primary"
                onClick={() =>
                  onConfirmed(current.rule, { text: current.readback, lang: current.lang })
                }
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
          {holdToSpeak}
          <p className="inv-lead" style={{ margin: "12px 0 6px" }}>
            {t("socho.type")}
          </p>
          <textarea
            className="inv-textarea"
            value={typed}
            lang={htmlLang(secondLang)}
            dir={getLanguage(secondLang)?.dir ?? "ltr"}
            placeholder={t("socho.typePlaceholder")}
            onChange={(e) => setTyped(e.target.value)}
          />
          <div className="inv-btn-row" style={{ marginTop: 9 }}>
            <button
              type="button"
              className="inv-btn inv-btn-primary"
              disabled={waiting || typed.trim() === ""}
              onClick={() => void makeRule(typed)}
            >
              {waiting ? t("socho.thinking") : t("check.submit")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
