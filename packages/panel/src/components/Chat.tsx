/**
 * The doubts tab.
 *
 * One hint at a time, and it asks a question back. The server prompt is what
 * actually holds the line on never handing over a solution or code; this
 * component only keeps the history and renders it.
 *
 * Two things arrive from outside: a `prefill` — a question typed into the
 * palette bar, or tapped from a follow-up chip elsewhere — which is sent as if
 * the student had typed it here, and the follow-up questions the server
 * suggests after each reply, which are offered as chips so a student who does
 * not know what to ask next still has a way in.
 */

import { useEffect, useRef, useState } from "react";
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
  prefill,
  t,
}: {
  transport: Transport;
  questionText: string;
  lang: string;
  prefill?: { text: string; nonce: number };
  t: T;
}) {
  const [history, setHistory] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const dir = getLanguage(lang)?.dir ?? "ltr";

  // The history the next request should carry. Kept in a ref as well so a
  // prefill that arrives while a reply is in flight still sees the real thread.
  const historyRef = useRef<Msg[]>([]);
  historyRef.current = history;

  const busyRef = useRef(false);
  busyRef.current = busy;

  const ask = async (message: string) => {
    const text = message.trim();
    if (!text || busyRef.current) return;

    const before = historyRef.current;
    setDraft("");
    setError(null);
    setFollowUps([]);
    setHistory([...before, { role: "user", content: text }]);
    setBusy(true);
    busyRef.current = true;

    try {
      const res = await transport.chat({ questionText, lang, history: before, message: text });
      setHistory((h) => [...h, { role: "assistant", content: res.reply }]);
      setFollowUps(res.followUps ?? []);
    } catch (err) {
      setError(
        err instanceof TransportError && err.code === "rate_limit"
          ? t("error.rateLimit")
          : t("error.sarvam"),
      );
    } finally {
      setBusy(false);
      busyRef.current = false;
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));
    }
  };

  // A question asked from the palette bar. The nonce is what makes the same
  // question asked twice go through twice.
  const lastPrefill = useRef<number>(-1);
  useEffect(() => {
    if (!prefill) return;
    if (prefill.nonce === lastPrefill.current) return;
    lastPrefill.current = prefill.nonce;
    void ask(prefill.text);
    // ask() is stable enough for this: it reads live state through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill?.nonce]);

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

      {followUps.length > 0 && !busy && (
        <div className="inv-chips" lang={lang} dir={dir}>
          {followUps.map((q, i) => (
            <button key={i} type="button" className="inv-chip" onClick={() => void ask(q)}>
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        className="inv-chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(draft);
        }}
      >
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
