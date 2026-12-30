/**
 * Parkho — run the rule and show what happened.
 *
 * The engine runs here, in the page. No request is made, nothing is asked of a
 * model: the verdict is arithmetic. The student's rule and the best answer are
 * animated side by side on the smallest case that tells them apart.
 *
 * A rule that survives is "not broken yet" — never accepted, correct or proved.
 */

import { useEffect, useRef, useState } from "react";
import { getQuestion, testRule, type Rule, type RuleReport, type Trace } from "@invariant/engine";
import { keepPairs, type T } from "../strings/index";
import { noteText, scoreText } from "../engineText";

/** An item the engine models as a span of time, so it can be drawn. */
function spanOf(item: unknown): { start: number; end: number } | null {
  if (typeof item !== "object" || item === null) return null;
  const o = item as Record<string, unknown>;
  if (typeof o.start === "number" && typeof o.end === "number") {
    return { start: o.start, end: o.end };
  }
  return null;
}

/**
 * The two runs, side by side.
 *
 * Where the items are spans — the ground bookings — they are drawn on a shared
 * timeline, so you can see the clash rather than read about it. Anything else
 * falls back to one line per step.
 */
function Steps({
  trace,
  scoreLabel,
  playTo,
  span,
  t,
}: {
  trace: Trace;
  scoreLabel: string;
  playTo: number;
  span: { min: number; max: number } | null;
  t: T;
}) {
  const shown = trace.steps.slice(0, playTo);
  const done = playTo >= trace.steps.length;

  // Drawn left to right in every language, because it is a timeline.
  return (
    <div dir="ltr">
      {span
        ? shown.map((s) => {
            const box = spanOf(s.item);
            if (!box) return null;
            const width = Math.max(span.max - span.min, 1);
            const left = ((box.start - span.min) / width) * 100;
            const w = ((box.end - box.start) / width) * 100;
            return (
              <div className="inv-track" key={s.index}>
                <div
                  className="inv-block"
                  data-kept={s.kept ? "true" : "false"}
                  style={{ left: `${left}%`, width: `${Math.max(w, 11)}%` }}
                  title={noteText(s.note, t)}
                >
                  {s.itemLabel}
                </div>
              </div>
            );
          })
        : shown.map((s) => (
            <div className="inv-stepline" key={s.index}>
              <b>{s.itemLabel}</b> → <span dir="auto">{keepPairs(noteText(s.note, t))}</span>
            </div>
          ))}

      {span && shown.length > 0 && (
        <div className="inv-axis">
          <span style={{ left: "0%" }}>{span.min}</span>
          <span style={{ left: "100%" }}>{span.max}</span>
        </div>
      )}

      {done && (
        <div className="inv-score">
          <b>{trace.score}</b>
          <span dir="auto">{scoreText(scoreLabel, t)}</span>
        </div>
      )}
    </div>
  );
}

export function Parkho({
  engineId,
  rule,
  readback,
  onAgain,
  t,
}: {
  engineId: string;
  rule: Rule;
  readback: string;
  onAgain(): void;
  t: T;
}) {
  const [report, setReport] = useState<RuleReport | null>(null);
  const [playTo, setPlayTo] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const q = getQuestion(engineId);
    if (!q) return;
    setReport(null);
    setPlayTo(0);
    // Let the "running" line paint before the engine takes the thread.
    const id = setTimeout(() => setReport(testRule(q, rule)), 16);
    return () => clearTimeout(id);
  }, [engineId, rule]);

  const failure = report?.smallestFailure;

  useEffect(() => {
    if (!failure) return;
    const total = Math.max(failure.yourTrace.steps.length, failure.bestTrace.steps.length);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setPlayTo(total);
      return;
    }

    setPlayTo(0);
    timerRef.current = setInterval(() => {
      setPlayTo((n) => {
        if (n >= total) {
          if (timerRef.current) clearInterval(timerRef.current);
          return n;
        }
        return n + 1;
      });
    }, 420);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [failure]);

  const q = getQuestion(engineId);
  if (!q) return <p className="inv-lead">{t("ext.cantTest")}</p>;
  if (!report) return <p className="inv-lead">{t("parkho.lead")}</p>;

  // One timeline for both columns, so the two runs are directly comparable.
  const span = (() => {
    if (!failure) return null;
    const spans = [...failure.yourTrace.steps, ...failure.bestTrace.steps]
      .map((s) => spanOf(s.item))
      .filter((x): x is { start: number; end: number } => x !== null);
    if (spans.length === 0) return null;
    return {
      min: Math.min(...spans.map((s) => s.start)),
      max: Math.max(...spans.map((s) => s.end)),
    };
  })();

  return (
    <div>
      <div className="inv-rule-card" style={{ marginTop: 0 }}>
        <b>{keepPairs(readback)}</b>
      </div>

      {report.status === "broken" && failure && (
        <>
          <div className="inv-verdict inv-verdict-fail" role="status">
            {/* The headline stays in Hindi on purpose — it is the one word every
                student in this country already knows from a judge page. */}
            <h3>Galat Jawab</h3>
            <p>{t("parkho.wrongSub")}</p>
            <small>
              {t("parkho.passed", { passed: report.casesPassed, total: report.casesTested })}
            </small>
          </div>

          <p className="inv-lead">{t("parkho.smallest")}</p>

          <div className="inv-grid">
            <dl className="inv-kv">
              <dt>{t("parkho.input")}</dt>
              <dd><bdi dir="ltr">{failure.input}</bdi></dd>
            </dl>
            <dl className="inv-kv inv-kv-bad">
              <dt>{t("parkho.yourOutput")}</dt>
              <dd>{failure.yourOutput}</dd>
            </dl>
            <dl className="inv-kv inv-kv-good">
              <dt>{t("parkho.expected")}</dt>
              <dd>{failure.expected}</dd>
            </dl>
          </div>

          <div className="inv-race">
            <div className="inv-race-col" data-side="yours">
              <h4>{t("parkho.yours")}</h4>
              <Steps
                trace={failure.yourTrace}
                scoreLabel={q.scoreLabel}
                playTo={playTo}
                span={span}
                t={t}
              />
            </div>
            <div className="inv-race-col" data-side="best">
              <h4>{t("parkho.best")}</h4>
              <Steps
                trace={failure.bestTrace}
                scoreLabel={q.scoreLabel}
                playTo={playTo}
                span={span}
                t={t}
              />
            </div>
          </div>

          <p className="inv-note">{t("parkho.kindWord")}</p>
        </>
      )}

      {report.status === "not_broken_yet" && (
        <div className="inv-verdict inv-verdict-pass" role="status">
          <h3>{t("parkho.survived")}</h3>
          <p>{t("parkho.survivedSub", { total: report.casesTested })}</p>
          <small>{t("parkho.survivedNote")}</small>
        </div>
      )}

      {report.status === "slow_but_works" && (
        <div className="inv-verdict inv-verdict-slow" role="status">
          <h3>{t("parkho.slow")}</h3>
          <p dir="auto">{noteText(report.costNote ?? "", t)}</p>
        </div>
      )}

      {report.status === "unsupported" && (
        <div className="inv-card">
          <p style={{ margin: 0 }}>{t("socho.unsupported")}</p>
        </div>
      )}

      {report.status === "unclear" && (
        <div className="inv-card">
          <p style={{ margin: 0 }}>{report.question ?? t("socho.unclear")}</p>
        </div>
      )}

      <div className="inv-btn-row" style={{ marginTop: 16 }}>
        <button type="button" className="inv-btn inv-btn-primary" onClick={onAgain}>
          {t("parkho.again")}
        </button>
      </div>
    </div>
  );
}
