/**
 * The doubts tab.
 *
 * One hint at a time, and it asks a question back. The server prompt is what
 * actually holds the line on never handing over a solution or code; this
 * component only keeps the history and renders it.
 */

import { useRef, useState } from "react";
import { getLanguage } from "@invariant/config";
import type { T } from "../strings/index";
import type { Transport } from "../types";
import { TransportError } from "../types";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

export function Chat({
  transport,
  questionText,
  lang,
  t,
}: {
  transport: Transport;
  questionText: string;
  lang: string;
  t: T;
}) {
  const [history, setHistory] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const dir = getLanguage(lang)?.dir ?? "ltr";

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = draft.trim();
    if (!message || busy) return;

    setDraft("");
    setError(null);
    setHistory((h) => [...h, { role: "user", content: message }]);
    setBusy(true);

    try {
      const { reply } = await transport.chat({ questionText, lang, history, message });
      setHistory((h) => [...h, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(
        err instanceof TransportError && err.code === "rate_limit"
          ? t("error.rateLimit")
          : t("error.sarvam"),
      );
    } finally {
      setBusy(false);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));
    }
  };

  return (
    <div>
      <p className="inv-lead">{t("chat.oneHint")}</p>
      {error && <div className="inv-error">{error}</div>}

      <div className="inv-chat">
        {history.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "inv-msg inv-msg-user" : "inv-msg inv-msg-bot"}
            lang={lang}
            dir={dir}
          >
            {m.content}
          </div>
        ))}
        {busy && <div className="inv-msg inv-msg-bot">{t("chat.thinking")}</div>}
        <div ref={endRef} />
      </div>

      <form className="inv-chat-form" onSubmit={send}>
        <input
          className="inv-input"
          value={draft}
          lang={lang}
          dir={dir}
          placeholder={t("chat.placeholder")}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={t("chat.placeholder")}
        />
        <button type="submit" className="inv-btn inv-btn-primary" disabled={busy || !draft.trim()}>
          {t("chat.send")}
        </button>
      </form>
    </div>
  );
}
