/**
 * The voice button and the language picker.
 *
 * The button sits in the top-right corner of whatever hosts it and is always
 * visible. It shows a speaker and the current language in that language's own
 * script; the language half opens the picker.
 */

import { useEffect, useRef, type KeyboardEvent } from "react";
import { LANGUAGES, getLanguage, htmlLang } from "@invariant/config";
import type { T } from "../strings/index";

export function SpeakerIcon() {
  return (
    <svg className="inv-speaker" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5 6.5 9H3v6h3.5L11 19V5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 8.5a4.5 4.5 0 0 1 0 7M18.5 5.5a8.5 8.5 0 0 1 0 13"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The quick language pills plus the Explain button.
 *
 * Three languages are one tap away; the rest are behind the pill that opens
 * the full picker. The current language is always one of the pills, so it is
 * never a mystery which one you are listening in.
 */
export function VoiceButton({
  lang,
  speaking,
  busy,
  onSpeak,
  onPickLanguage,
  onPick,
  quick = ["hi-IN", "ta-IN", "en-IN"],
  t,
}: {
  lang: string;
  speaking: boolean;
  busy: boolean;
  onSpeak(): void;
  onPickLanguage(): void;
  onPick?(code: string): void;
  quick?: string[];
  t: T;
}) {
  // Whatever is selected is always shown, even if it is not one of the three.
  const codes = quick.includes(lang) ? quick : [lang, ...quick.slice(0, 2)];

  return (
    <div className="inv-bar">
      {codes.map((code) => {
        const l = getLanguage(code);
        if (!l) return null;
        return (
          <button
            key={code}
            type="button"
            className="inv-pill"
            lang={htmlLang(code)}
            dir={l.dir}
            aria-pressed={code === lang}
            onClick={() => (onPick ? onPick(code) : onPickLanguage())}
          >
            {l.endonym}
          </button>
        );
      })}

      <button
        type="button"
        className="inv-pill inv-pill-more"
        onClick={onPickLanguage}
        aria-label={`+${LANGUAGES.length - codes.length} ${t("lang.choose")}`}
      >
        +{LANGUAGES.length - codes.length}
      </button>

      <button
        type="button"
        className="inv-explain"
        data-speaking={speaking ? "true" : "false"}
        onClick={onSpeak}
        disabled={busy}
      >
        <SpeakerIcon />
        <span>{t(speaking ? "voice.explaining" : "voice.explain")}</span>
      </button>
    </div>
  );
}

export function LanguagePicker({
  lang,
  onPick,
  onClose,
  t,
}: {
  lang: string;
  onPick(code: string): void;
  onClose(): void;
  t: T;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // Focus once. The parent redraws on every spoken sentence, and taking focus
  // back each time threw a keyboard user to the top of the list.
  // On the way out, focus goes back to whatever opened the list. The root is
  // asked, not the document, because in the extension that is a shadow root.
  useEffect(() => {
    const root = ref.current?.getRootNode() as Document | ShadowRoot | undefined;
    const opener = root?.activeElement as HTMLElement | null | undefined;
    ref.current?.focus();
    return () => opener?.focus?.();
  }, []);

  /** Escape closes, and Tab goes round inside the list rather than behind it. */
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const stops = ref.current?.querySelectorAll<HTMLElement>("button");
    const first = stops?.[0];
    const last = stops?.[stops.length - 1];
    if (!first || !last) return;
    const root = ref.current?.getRootNode() as Document | ShadowRoot;
    const at = root.activeElement;
    if (e.shiftKey && (at === first || at === ref.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && at === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const speak = LANGUAGES.filter((l) => l.voice);
  const textOnly = LANGUAGES.filter((l) => !l.voice);

  return (
    <div
      className="inv-picker-backdrop"
      onKeyDown={onKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="inv-picker"
        role="dialog"
        aria-modal="true"
        aria-label={t("lang.choose")}
        tabIndex={-1}
        ref={ref}
      >
        <h2>{t("lang.choose")}</h2>
        <p className="inv-picker-note">{t("chat.oneHint")}</p>

        <p className="inv-picker-group">{t("lang.speaks")}</p>
        <div className="inv-picker-grid">
          {speak.map((l) => (
            <button
              key={l.code}
              type="button"
              className="inv-lang"
              lang={htmlLang(l.code)}
              dir={l.dir}
              aria-pressed={l.code === lang}
              onClick={() => onPick(l.code)}
            >
              <b>{l.endonym}</b>
              <span>{l.english}</span>
            </button>
          ))}
        </div>

        <p className="inv-picker-group">{t("lang.textOnly")}</p>
        <div className="inv-picker-grid">
          {textOnly.map((l) => (
            <button
              key={l.code}
              type="button"
              className="inv-lang"
              lang={htmlLang(l.code)}
              dir={l.dir}
              aria-pressed={l.code === lang}
              onClick={() => onPick(l.code)}
            >
              <b>{l.endonym}</b>
              <span>{l.english}</span>
            </button>
          ))}
        </div>

        <div className="inv-btn-row" style={{ marginTop: 16 }}>
          <button type="button" className="inv-btn" onClick={onClose}>
            {t("lang.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
