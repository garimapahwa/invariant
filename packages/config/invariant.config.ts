/**
 * invariant.config.ts — the one config file.
 *
 * Product name, tagline, every Sarvam model ID and endpoint, all 23 languages,
 * and the shared limits. Nothing else in the repo should hard-code a model ID,
 * an endpoint, a language code or a character cap.
 *
 * Model IDs are written as literals on purpose (the brief asks for it), so a
 * grep for e.g. "bulbul:v4-flash" lands here.
 */

/* ------------------------------------------------------------------ *
 * Product
 * ------------------------------------------------------------------ */

export const PRODUCT = {
  name: "Invariant",
  tagline: "Change the language. The logic stays the same.",
  hackathon: "Sarvam Year-End Hackathon",
  track: "Learn a New Skill",
  /** Not affiliated with LeetCode. Shown in the footer of both surfaces. */
  disclaimer: "Not affiliated with LeetCode.",
  repo: "https://github.com/garimapahwa/invariant",
  /**
   * Where this is deployed, and the only server the extension talks to.
   *
   * Use the production alias, never a per-deployment URL: Vercel puts
   * Deployment Protection on those, so `invariant-abc123-….vercel.app` opens
   * for the owner and shows everyone else a login screen.
   *
   * `host_permissions` in apps/extension/public/manifest.json has to carry this
   * same origin. A manifest cannot import, so that one copy is by hand — if the
   * two drift, the extension loads and then fails every request.
   */
  site: "https://invariant-gamma.vercel.app",
} as const;

/* ------------------------------------------------------------------ *
 * Sarvam — endpoints and model IDs
 *
 * Confirmed against https://docs.sarvam.ai/llms.txt on 2026-12-28.
 * Auth header is `api-subscription-key`. The key lives on the server only.
 * ------------------------------------------------------------------ */

export const SARVAM = {
  baseUrl: "https://api.sarvam.ai",
  /** Exact auth header name. Not `Authorization`. */
  authHeader: "api-subscription-key",

  /** Speech to text. REST clips are capped at 30 seconds. */
  stt: {
    path: "/speech-to-text",
    model: "saaras:v4",
    /** Code-mixed mode. One word, no hyphen — unlike translate's `modern-colloquial`. */
    mode: "codemix",
    maxClipSeconds: 30,
    /** Sent as a single form field holding a JSON-encoded array. Max 50 terms, 64 chars each. */
    keyterms: [
      "interval",
      "array",
      "deadline",
      "sort",
      "shortest",
      "longest",
      "start",
      "end",
      "duration",
      "overlap",
      "greedy",
      "slack",
      "booking",
      "lateness",
    ],
  },

  /** Writes the explanation, and turns a spoken approach into a rule. */
  llm: {
    path: "/v2/chat/completions",
    model: "sarvam-105b",
    /** Strict JSON via response_format.json_schema. */
    responseFormatType: "json_schema",
  },

  /** The chatbot. Same request shape as sarvam-105b; reasoning is always off. */
  chat: {
    path: "/v2/chat/completions",
    model: "sarvam-105b-conversations",
  },

  /**
   * Yes/no: does this rule match what the student said?
   * Returns `answers[id].noul`, a probability of yes in [0,1].
   * There is no boolean and no `confidence` field for noul questions —
   * we apply our own threshold.
   */
  prism: {
    path: "/v2/systemone",
    model: "sarvam-prism",
    questionType: "noul",
    /** Below this, ask a follow-up question instead of running the rule. */
    threshold: 0.8,
  },

  /** The voice. `model` MUST be sent — omitting it silently gives bulbul:v3. */
  tts: {
    path: "/text-to-speech",
    model: "bulbul:v4-flash",
    /**
     * Verified against the live API on 2026-12-29: the target language field is
     * `target_language_code`. A request using `language_code` is rejected.
     */
    languageField: "target_language_code",
    maxChars: 2500,
    defaultPace: 1.0,
    /** Allowed pace range, used by the slower/faster controls. */
    minPace: 0.5,
    maxPace: 2.0,
    outputAudioCodec: "wav",
    speechSampleRate: 22050,
  },

  /** Interface text in the 11 voice languages. */
  translateColloquial: {
    path: "/translate",
    model: "mayura:v1",
    mode: "modern-colloquial",
    maxChars: 1000,
  },

  /** Interface text in the other 12 languages. Only `formal` mode. */
  translateWide: {
    path: "/translate",
    model: "sarvam-translate:v1",
    mode: "formal",
    maxChars: 2000,
  },
} as const;

/* ------------------------------------------------------------------ *
 * Languages — 23
 * ------------------------------------------------------------------ */

export type LangCode =
  | "hi-IN" | "bn-IN" | "ta-IN" | "te-IN" | "kn-IN" | "ml-IN"
  | "mr-IN" | "gu-IN" | "pa-IN" | "od-IN" | "en-IN"
  | "as-IN" | "ur-IN" | "ne-IN" | "kok-IN" | "ks-IN" | "sd-IN"
  | "sa-IN" | "sat-IN" | "mni-IN" | "brx-IN" | "mai-IN" | "doi-IN";

export interface Language {
  code: LangCode;
  /** The language's name in its own script. Never an English exonym. */
  endonym: string;
  /** English name, for the aria-label only. */
  english: string;
  /** Can Bulbul speak it and can we hear it back as audio? */
  voice: boolean;
  /** Bulbul v4-flash speaker. Null for the 12 text-only languages. */
  speaker: string | null;
  /** Which translate model reaches this language. */
  translator: "mayura:v1" | "sarvam-translate:v1";
  dir: "ltr" | "rtl";
  /** Noto family to load for this script. */
  font: string;
}

/**
 * The 11 that speak and listen, then the 12 that are text-only for now.
 * Speakers are from the bulbul:v4-flash catalogue; teaching-leaning voices
 * (edtech / narration / conversational) were preferred.
 */
export const LANGUAGES: readonly Language[] = [
  // ---- speak and listen (11) ----
  { code: "hi-IN",  endonym: "हिन्दी",      english: "Hindi",     voice: true, speaker: "ritu_hi_edtech",        translator: "mayura:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "bn-IN",  endonym: "বাংলা",       english: "Bengali",   voice: true, speaker: "roopa_bn_conversational", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Bengali" },
  { code: "ta-IN",  endonym: "தமிழ்",        english: "Tamil",     voice: true, speaker: "meenakshi_ta_narration", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Tamil" },
  { code: "te-IN",  endonym: "తెలుగు",      english: "Telugu",    voice: true, speaker: "kavitha_te_conversation", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Telugu" },
  { code: "kn-IN",  endonym: "ಕನ್ನಡ",       english: "Kannada",   voice: true, speaker: "chaitra_kn_conversation", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Kannada" },
  { code: "ml-IN",  endonym: "മലയാളം",     english: "Malayalam", voice: true, speaker: "nimisha_ml_companion",  translator: "mayura:v1", dir: "ltr", font: "Noto Sans Malayalam" },
  { code: "mr-IN",  endonym: "मराठी",       english: "Marathi",   voice: true, speaker: "ritu_mr_narration",     translator: "mayura:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "gu-IN",  endonym: "ગુજરાતી",     english: "Gujarati",  voice: true, speaker: "pooja_gu_conversational", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Gujarati" },
  { code: "pa-IN",  endonym: "ਪੰਜਾਬੀ",      english: "Punjabi",   voice: true, speaker: "harpreet_pa_narration", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Gurmukhi" },
  // Odia is od-IN on the REST APIs we use (or-IN only on Realtime/Dictate/Dubbing).
  { code: "od-IN",  endonym: "ଓଡ଼ିଆ",       english: "Odia",      voice: true, speaker: "jyotirmayee_or_edtech", translator: "mayura:v1", dir: "ltr", font: "Noto Sans Oriya" },
  { code: "en-IN",  endonym: "English",     english: "English",   voice: true, speaker: "ritu_en_edtech",        translator: "mayura:v1", dir: "ltr", font: "Inter" },

  // ---- text only for now (12) ----
  { code: "as-IN",  endonym: "অসমীয়া",      english: "Assamese",  voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Bengali" },
  { code: "ur-IN",  endonym: "اردو",         english: "Urdu",      voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "rtl", font: "Noto Nastaliq Urdu" },
  { code: "ne-IN",  endonym: "नेपाली",       english: "Nepali",    voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "kok-IN", endonym: "कोंकणी",       english: "Konkani",   voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "ks-IN",  endonym: "کٲشُر",        english: "Kashmiri",  voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "rtl", font: "Noto Nastaliq Urdu" },
  // Sarvam Translate writes Sindhi in Devanagari, so it reads left to right.
  { code: "sd-IN",  endonym: "सिन्धी",       english: "Sindhi",    voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "sa-IN",  endonym: "संस्कृतम्",     english: "Sanskrit",  voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "sat-IN", endonym: "ᱥᱟᱱᱛᱟᱲᱤ",     english: "Santali",   voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Ol Chiki" },
  { code: "mni-IN", endonym: "ꯃꯤꯇꯩꯂꯣꯟ",     english: "Manipuri",  voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Meetei Mayek" },
  { code: "brx-IN", endonym: "बर'",          english: "Bodo",      voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "mai-IN", endonym: "मैथिली",       english: "Maithili",  voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "doi-IN", endonym: "डोगरी",        english: "Dogri",     voice: false, speaker: null, translator: "sarvam-translate:v1", dir: "ltr", font: "Noto Sans Devanagari" },
] as const;

export const DEFAULT_LANG: LangCode = "hi-IN";

export const VOICE_LANGUAGES = LANGUAGES.filter((l) => l.voice);
export const TEXT_ONLY_LANGUAGES = LANGUAGES.filter((l) => !l.voice);

export function getLanguage(code: string): Language | undefined {
  return LANGUAGES.find((l) => l.code === code);
}

/**
 * The code to put in an HTML `lang` attribute. Sarvam calls Odia `od`, but the
 * registered code that browsers and screen readers know is `or`.
 */
export function htmlLang(code: string): string {
  return code === "od-IN" ? "or-IN" : code;
}

/**
 * Technical words that stay in English in every language. The student is
 * learning to read these on the page; translating them defeats the point.
 */
export const KEEP_IN_ENGLISH = [
  "array", "deadline", "interval", "sort", "input", "output",
  "start", "end", "overlap", "index", "loop", "greedy", "slack",
] as const;

/* ------------------------------------------------------------------ *
 * Limits — the explanation length, and per-visitor request caps
 * ------------------------------------------------------------------ */

export const LIMITS = {
  /** The spoken retelling. Shorter than Bulbul's 2,500 so a sentence never splits. */
  explanationMaxChars: 1200,
  /** Fixed interface strings, translated once and cached as JSON. */
  uiStringMaxChars: 1000,
  /** Mic clip, matching the Saaras REST cap. */
  recordingMaxSeconds: 30,
  rateLimit: {
    perVisitorPerMinute: 20,
    perVisitorPerDay: 200,
    perDayGlobal: 5000,
    /** Speech is asked for one sentence at a time, so it has its own, larger cap. */
    speechPerVisitorPerMinute: 90,
    speechPerVisitorPerDay: 1500,
    speechPerDayGlobal: 20000,
  },
} as const;

/* ------------------------------------------------------------------ *
 * The extension's reach
 * ------------------------------------------------------------------ */

export const EXTENSION = {
  /** Problem pages only. Contest pages are explicitly excluded. */
  matches: ["https://leetcode.com/problems/*"],
  excludeMatches: ["https://leetcode.com/contest/*"],
  /** Where the question text lives. Checked at runtime; we fall back to a selection prompt. */
  descriptionSelector: 'div[data-track-load="description_content"]',
  /**
   * The one question whose ideas we can actually test, via Question A's engine.
   * Non-overlapping Intervals: answer = total intervals − the most we can keep.
   */
  testableSlug: "non-overlapping-intervals",
  testableNumber: 435,
} as const;
