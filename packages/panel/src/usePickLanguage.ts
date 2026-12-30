/**
 * Tapping a language gives you the question in that language.
 *
 * It used to change the labels and nothing else: the explanation on screen
 * vanished, the question stayed in English, and the student had to work out
 * that a second button was needed. Now the tap is the request.
 *
 * Only from the retelling, though. Someone in the middle of a doubt or of
 * testing an idea stays where they are, and carries on in the new language.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { TabId } from "./types";
import type { Voice } from "./useVoice";

export function usePickLanguage(lang: string, setLang: (code: string) => void, voice: Voice) {
  const tabRef = useRef<TabId>("samjho");
  const [asked, setAsked] = useState(0);

  const voiceRef = useRef(voice);
  voiceRef.current = voice;

  // Runs after the voice has let go of the old language, because it is declared
  // after it. Starting inside the tap itself would still be holding the old one.
  useEffect(() => {
    if (asked > 0) void voiceRef.current.start();
  }, [asked]);

  /** Explain the question in whatever language is chosen. */
  const explain = useCallback(() => {
    // Inside the tap, or Safari never lets the sound start.
    voiceRef.current.unlock();
    setAsked((n) => n + 1);
  }, []);

  const pick = useCallback(
    (code: string) => {
      const already = code === lang && voiceRef.current.state === "loading";
      setLang(code);
      if (tabRef.current === "samjho" && !already) explain();
    },
    [explain, lang, setLang],
  );

  const onTab = useCallback((tab: TabId) => {
    tabRef.current = tab;
  }, []);

  return { pick, explain, onTab };
}
