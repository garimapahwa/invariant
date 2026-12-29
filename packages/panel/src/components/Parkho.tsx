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
import type { T } from "../strings/index";

function Steps({ trace, side, playTo }: { trace: Trace; side: "yours" | "best"; playTo: number }) {
  return (
    <div>
      {trace.steps.slice(0, playTo).map((s) => (
        <div
          key={s.index}
          className="inv-step"
          data-kept={s.kept ? "true" : "false"}
          style={{ animationDelay: "0ms" }}
        >
          <span className="inv-step-label">{s.itemLabel}</span>
          <span className="inv-step-note">{s.note}</span>
        </div>
      ))}
      {playTo >= trace.steps.length && (
        <div className="inv-score">
          <b>{trace.score}</b>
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

  return (
    <div>
      <div className="inv-rule-card" style={{ marginTop: 0 }}>
        <b>{readback}</b>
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
              <dd>{failure.input}</dd>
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
              <Steps trace={failure.yourTrace} side="yours" playTo={playTo} />
            </div>
            <div className="inv-race-col" data-side="best">
              <h4>{t("parkho.best")}</h4>
              <Steps trace={failure.bestTrace} side="best" playTo={playTo} />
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
          <p>{report.costNote}</p>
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
