/**
 * Check — one tiny example, answered as a single number.
 *
 * The engine knows the answer; the AI is never asked. Getting it wrong is not
 * a failure state, it just means the retelling has not landed yet, so we offer
 * a different story rather than the same words again.
 */

import { useState } from "react";
import { checkExample, type QuestionId } from "@invariant/engine";
import type { T } from "../strings/index";
import { scoreText } from "../engineText";

export function Check({
  engineId,
  onExplainDifferently,
  t,
}: {
  engineId: string;
  onExplainDifferently(): void;
  t: T;
}) {
  const example = checkExample(engineId as QuestionId);
  const [value, setValue] = useState("");
  const [verdict, setVerdict] = useState<"right" | "wrong" | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(value.trim());
    if (!Number.isFinite(n) || value.trim() === "") return;
    setVerdict(n === example.answer ? "right" : "wrong");
  };

  return (
    <div>
      <p className="inv-lead">{t("check.lead")}</p>

      <div className="inv-card">
        <dl className="inv-kv" style={{ border: 0, padding: 0, background: "none" }}>
          <dt>{t("parkho.input")}</dt>
          <dd><bdi dir="ltr">{example.input}</bdi></dd>
        </dl>
        <p style={{ margin: "10px 0 0", fontSize: 14 }}>
          {t("check.asks")} <span style={{ color: "var(--text-dim)" }}>({scoreText(example.asksFor, t)})</span>
        </p>
      </div>

      <form onSubmit={submit} className="inv-btn-row" style={{ marginTop: 12 }}>
        <input
          className="inv-input inv-num"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setVerdict(null);
          }}
          placeholder={t("check.placeholder")}
          aria-label={t("check.asks")}
        />
        <button type="submit" className="inv-btn inv-btn-primary" disabled={value.trim() === ""}>
          {t("check.submit")}
        </button>
      </form>

      {verdict === "right" && (
        <div
          className="inv-verdict inv-verdict-pass"
          style={{ marginTop: 14 }}
          role="status"
        >
          <p style={{ fontSize: 15, margin: 0 }}>{t("check.right")}</p>
        </div>
      )}

      {verdict === "wrong" && (
        <div className="inv-card" style={{ marginTop: 14, borderColor: "var(--marigold)" }} role="status">
          <p style={{ margin: 0 }}>{t("check.wrong")}</p>
          <div className="inv-btn-row" style={{ marginTop: 10 }}>
            <button type="button" className="inv-btn inv-btn-primary" onClick={onExplainDifferently}>
              {t("voice.again")}
            </button>
            <button
              type="button"
              className="inv-btn"
              onClick={() => {
                setValue("");
                setVerdict(null);
              }}
            >
              {t("check.retry")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
