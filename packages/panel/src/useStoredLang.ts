/**
 * Remember the language choice.
 *
 * Stored under one key in localStorage, read once on mount. The first visit
 * takes a hint from the browser's own languages before falling back to the
 * default, so someone whose phone is already in Tamil does not have to go
 * hunting through the picker to be understood.
 */

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_LANG, LANGUAGES, getLanguage } from "@invariant/config";

const KEY = "invariant.lang";

function guessFromBrowser(): string | null {
  if (typeof navigator === "undefined") return null;
  // Most phones here list English first and the student's own language after it.
  // Someone who has both is here for the second one.
  const wanted = [...(navigator.languages ?? [navigator.language])].sort(
    (a, b) => Number(/^en\b/i.test(a)) - Number(/^en\b/i.test(b)),
  );
  for (const raw of wanted) {
    if (!raw) continue;
    const exact = getLanguage(raw);
    if (exact) return exact.code;
    const base = raw.split("-")[0]?.toLowerCase();
    const match = LANGUAGES.find((l) => l.code.split("-")[0] === base);
    if (match) return match.code;
  }
  return null;
}

export function useStoredLang(): [string, (code: string) => void] {
  // Start at the default so the server and the first client paint agree.
  const [lang, setLang] = useState<string>(DEFAULT_LANG);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch {
      /* private mode, or storage blocked — the default is fine */
    }
    const next = (stored && getLanguage(stored) ? stored : null) ?? guessFromBrowser();
    if (next && next !== lang) setLang(next);
    // Only ever runs once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = useCallback((code: string) => {
    if (!getLanguage(code)) return;
    setLang(code);
    try {
      localStorage.setItem(KEY, code);
    } catch {
      /* not worth bothering the student about */
    }
  }, []);

  return [lang, choose];
}
