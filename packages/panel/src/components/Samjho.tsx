/**
 * Samjho — the retelling.
 *
 * The explanation as text, with the sentence being spoken highlighted, and the
 * transport controls underneath. "Explain it differently" asks for a new
 * everyday story rather than a reworded version of the same one.
 *
 * Under that, two things that come back from the same call: the reasoning
 * behind the worked example, numbered, which is read rather than spoken; and
 * three questions the student might ask next, which drop straight into the
 * doubts tab when tapped.
 */

import { getLanguage, htmlLang } from "@invariant/config";
import { keepPairs, type T } from "../strings/index";
import type { Voice } from "../useVoice";

export function Samjho({
  voice,
  lang,
  onAsk,
  t,
}: {
  voice: Voice;
  lang: string;
  /** Tapping a follow-up asks it in the doubts tab. */
  onAsk?: (question: string) => void;
  t: T;
}) {
  const language = getLanguage(lang);
  const speaking = voice.state === "speaking";
  const paused = voice.state === "paused";
  const hasText = voice.sentences.length > 0;
  const dir = language?.dir ?? "ltr";

  return (
    <div>
      <p className="inv-lead">{hasText ? t("samjho.lead") : t("samjho.press")}</p>

      {voice.state === "loading" && !hasText && <p className="inv-lead">{t("socho.thinking")}</p>}

      {hasText && (
        <div className="inv-sentences" lang={htmlLang(lang)} dir={dir}>
          {voice.sentences.map((s, i) => (
            <p
              key={i}
              data-current={i === voice.current ? "true" : "false"}
              data-done={voice.current > i ? "true" : "false"}
            >
              {keepPairs(s)}
            </p>
          ))}
        </div>
      )}

      {/* Only where there is a voice. In the 12 text-only languages these did
          nothing, and Replay ended in "Sarvam did not answer". */}
      {hasText && language?.voice && (
        <div className="inv-controls">
          {speaking ? (
            <button type="button" className="inv-btn" onClick={voice.pause}>
              {t("voice.pause")}
            </button>
          ) : (
            paused && (
              <button type="button" className="inv-btn" onClick={voice.resume}>
                {t("voice.resume")}
              </button>
            )
          )}
          <button type="button" className="inv-btn" onClick={() => {
              voice.unlock();
              voice.replay();
            }}>
            {t("voice.replay")}
          </button>
          <button
            type="button"
            className="inv-btn"
            onClick={voice.slower}
            aria-label={t("voice.slower")}
          >
            {t("voice.slower")}
          </button>
          <button
            type="button"
            className="inv-btn"
            onClick={voice.faster}
            aria-label={t("voice.faster")}
          >
            {t("voice.faster")}
          </button>
          <button
            type="button"
            className="inv-btn"
            onClick={voice.stop}
            disabled={!speaking && !paused}
          >
            {t("voice.stop")}
          </button>
          <span className="inv-pace" aria-live="polite">
            {t("voice.speed")} {voice.pace.toFixed(2)}×
          </span>
        </div>
      )}

      {hasText && (
        <div className="inv-btn-row" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="inv-btn"
            onClick={() => {
              voice.unlock();
              void voice.start(Date.now() % 1000);
            }}
            disabled={voice.state === "loading"}
          >
            {t("voice.again")}
          </button>
        </div>
      )}

      {voice.walkthrough.length > 0 && (
        <section style={{ marginTop: 20 }}>
          <h3 className="inv-sub">{t("samjho.walkthrough")}</h3>
          <ol className="inv-walk" lang={htmlLang(lang)} dir={dir}>
            {voice.walkthrough.map((step, i) => (
              <li key={i}>{keepPairs(step)}</li>
            ))}
          </ol>
        </section>
      )}

      {voice.followUps.length > 0 && onAsk && (
        <section style={{ marginTop: 18 }}>
          <h3 className="inv-sub">{t("samjho.followUps")}</h3>
          <div className="inv-chips" lang={htmlLang(lang)} dir={dir}>
            {voice.followUps.map((q, i) => (
              <button key={i} type="button" className="inv-chip" onClick={() => onAsk(q)}>
                {keepPairs(q)}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
