/**
 * The voice button and the language picker.
 *
 * The button sits in the top-right corner of whatever hosts it and is always
 * visible. It shows a speaker and the current language in that language's own
 * script; the language half opens the picker.
 */

import { useEffect, useRef } from "react";
import { LANGUAGES, getLanguage } from "@invariant/config";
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

export function VoiceButton({
  lang,
  speaking,
  busy,
  onSpeak,
  onPickLanguage,
  t,
}: {
  lang: string;
  speaking: boolean;
  busy: boolean;
  onSpeak(): void;
  onPickLanguage(): void;
  t: T;
}) {
  const language = getLanguage(lang);
  return (
    <div className="inv-voice" data-speaking={speaking ? "true" : "false"}>
      <button
        type="button"
        className="inv-voice-main"
        onClick={onSpeak}
        disabled={busy}
        aria-label={t(speaking ? "voice.explaining" : "voice.explain")}
      >
        <SpeakerIcon />
        <span>{t(speaking ? "voice.explaining" : "voice.explain")}</span>
      </button>
      <button
        type="button"
        className="inv-voice-lang"
        onClick={onPickLanguage}
        aria-label={t("lang.choose")}
      >
        {language?.endonym ?? lang}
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const speak = LANGUAGES.filter((l) => l.voice);
  const textOnly = LANGUAGES.filter((l) => !l.voice);

  return (
    <div
      className="inv-picker-backdrop"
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
              lang={l.code}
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
              lang={l.code}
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
