/**
 * @invariant/panel — the shared panel, used by the demo page and the extension.
 *
 * Nothing in here holds a key or calls Sarvam directly. Every call goes through
 * the `Transport` the host supplies.
 */

export { Panel, scriptOf } from "./Panel";
export { VoiceButton, LanguagePicker, SpeakerIcon } from "./components/VoiceButton";
export { Samjho } from "./components/Samjho";
export { Check } from "./components/Check";
export { Socho } from "./components/Socho";
export { Parkho } from "./components/Parkho";
export { Chat } from "./components/Chat";
export { useVoice, type Voice, type VoiceState } from "./useVoice";
export { useStoredLang } from "./useStoredLang";
export { usePickLanguage } from "./usePickLanguage";
export { useMic, type Mic, type MicState } from "./useMic";
export { PANEL_CSS } from "./styles";
export {
  makeT,
  hasBundle,
  translatedLanguages,
  SOURCE,
  STRING_KEYS,
  fill,
  type T,
  type StringKey,
} from "./strings/index";
export * from "./types";
