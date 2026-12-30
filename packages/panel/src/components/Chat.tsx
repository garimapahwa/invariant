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
import { getLanguage, htmlLang } from "@invariant/config";
import { keepPairs, type StringKey, type T } from "../strings/index";
import type { Transport } from "../types";
import { TransportError } from "../types";

interface Msg {
  role: "user" | "assistant";
  content: string;
  /** The language it was asked or answered in. */
  lang: string;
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
  const [error, setError] = useState<StringKey | null>(null);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const dir = getLanguage(lang)?.dir ?? "ltr";

  // The history the next request should carry. Kept in a ref as well so a
  // prefill that arrives while a reply is in flight still sees the real thread.
  const historyRef = useRef<Msg[]>([]);
  historyRef.current = history;

  const langRef = useRef(lang);
  langRef.current = lang;

  const busyRef = useRef(false);
  busyRef.current = busy;

  const ask = async (message: string) => {
    const text = message.trim();
    if (!text || busyRef.current) return;

    const before = historyRef.current;
    setDraft("");
    setError(null);
    setFollowUps([]);
    setHistory([...before, { role: "user", content: text, lang }]);
    setBusy(true);
    busyRef.current = true;

    try {
      const askIn = (at: string) => {
        // Only this language's part of the thread goes along. Sent the Tamil
        // before a Hindi question, the model answers the Hindi one in Tamil.
        const thread = before.filter((m) => m.lang === at).map(({ role, content }) => ({ role, content }));
        return transport.chat({ questionText, lang: at, history: thread, message: text });
      };
      let at = lang;
      let res = await askIn(at);
      // Switched language while it was thinking: they want it in the new one.
      if (langRef.current !== at) {
        at = langRef.current;
        res = await askIn(at);
      }
      setHistory([
        ...before,
        { role: "user", content: text, lang: at },
        { role: "assistant", content: res.reply, lang: at },
      ]);
      if (langRef.current === at) setFollowUps(res.followUps ?? []);
    } catch (err) {
      setError(
        err instanceof TransportError && err.code === "rate_limit"
          ? "error.rateLimit"
          : "error.sarvam",
      );
    } finally {
      setBusy(false);
      busyRef.current = false;
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));
    }
  };

  // Chips belong to the language they were written in.
  useEffect(() => setFollowUps([]), [lang]);

  // A question asked from the palette bar. The nonce is what makes the same
  // question asked twice go through twice. One that was already there when this
  // opened has been asked before, so it is not asked again.
  const lastPrefill = useRef<number>(prefill?.nonce ?? -1);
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
      {error && <div className="inv-error">{t(error)}</div>}

      <div className="inv-chat">
        {history.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "inv-msg inv-msg-user" : "inv-msg inv-msg-bot"}
            lang={htmlLang(m.lang)}
            dir={getLanguage(m.lang)?.dir ?? "ltr"}
          >
            {keepPairs(m.content)}
          </div>
        ))}
        {busy && <div className="inv-msg inv-msg-bot">{t("chat.thinking")}</div>}
        <div ref={endRef} />
      </div>

      {followUps.length > 0 && !busy && (
        <div className="inv-chips" lang={htmlLang(lang)} dir={dir}>
          {followUps.map((q, i) => (
            <button key={i} type="button" className="inv-chip" onClick={() => void ask(q)}>
              {keepPairs(q)}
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
          lang={htmlLang(lang)}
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
