/**
 * Interface text lookup.
 *
 * Everything was translated ahead of time by scripts/gen-ui-strings.mjs. A
 * language with no file falls back to English, key by key, so a half-finished
 * language shows English where it has to and its own words everywhere else —
 * never a blank.
 */

import { getLanguage } from "@invariant/config";
import { SOURCE, fill, type StringKey } from "./source";

// The 11 that speak and listen.
import hiIN from "./generated/hi-IN.json";
import bnIN from "./generated/bn-IN.json";
import taIN from "./generated/ta-IN.json";
import teIN from "./generated/te-IN.json";
import knIN from "./generated/kn-IN.json";
import mlIN from "./generated/ml-IN.json";
import mrIN from "./generated/mr-IN.json";
import guIN from "./generated/gu-IN.json";
import paIN from "./generated/pa-IN.json";
import odIN from "./generated/od-IN.json";

// The 12 that are text only.
import asIN from "./generated/as-IN.json";
import urIN from "./generated/ur-IN.json";
import neIN from "./generated/ne-IN.json";
import kokIN from "./generated/kok-IN.json";
import ksIN from "./generated/ks-IN.json";
import sdIN from "./generated/sd-IN.json";
import saIN from "./generated/sa-IN.json";
import satIN from "./generated/sat-IN.json";
import mniIN from "./generated/mni-IN.json";
import brxIN from "./generated/brx-IN.json";
import maiIN from "./generated/mai-IN.json";
import doiIN from "./generated/doi-IN.json";

export type { StringKey } from "./source";
export { SOURCE, fill, STRING_KEYS } from "./source";

type Bundle = Partial<Record<StringKey, string>>;

/**
 * Generated bundles. Add a language here after running the generator for it;
 * missing languages are not an error, they just read in English.
 *
 * A few of these are English throughout, because Mayura does not translate
 * into those languages yet and the generator wrote the source back rather than
 * inventing something. `translatedLanguages()` is honest about which ones.
 */
const BUNDLES: Record<string, Bundle> = {
  "hi-IN": hiIN as Bundle,
  "bn-IN": bnIN as Bundle,
  "ta-IN": taIN as Bundle,
  "te-IN": teIN as Bundle,
  "kn-IN": knIN as Bundle,
  "ml-IN": mlIN as Bundle,
  "mr-IN": mrIN as Bundle,
  "gu-IN": guIN as Bundle,
  "pa-IN": paIN as Bundle,
  "od-IN": odIN as Bundle,
  "as-IN": asIN as Bundle,
  "ur-IN": urIN as Bundle,
  "ne-IN": neIN as Bundle,
  "kok-IN": kokIN as Bundle,
  "ks-IN": ksIN as Bundle,
  "sd-IN": sdIN as Bundle,
  "sa-IN": saIN as Bundle,
  "sat-IN": satIN as Bundle,
  "mni-IN": mniIN as Bundle,
  "brx-IN": brxIN as Bundle,
  "mai-IN": maiIN as Bundle,
  "doi-IN": doiIN as Bundle,
};

export function hasBundle(lang: string): boolean {
  return lang === "en-IN" || lang in BUNDLES;
}

/** Whether this language has its own words for one line. */
export function hasString(lang: string, key: StringKey): boolean {
  return lang === "en-IN" || BUNDLES[lang]?.[key] !== undefined;
}

/**
 * Which languages actually have interface text of their own.
 *
 * A bundle whose every value is the English source is not a translation, and
 * saying otherwise on the site would be a claim we cannot back. One sampled key
 * is enough to tell them apart: a real bundle differs on "voice.explain".
 */
export function translatedLanguages(): string[] {
  const real = Object.entries(BUNDLES)
    .filter(([, b]) => b["voice.explain"] !== SOURCE["voice.explain"])
    .map(([code]) => code);
  return ["en-IN", ...real];
}

/**
 * A translator bound to one language.
 *
 * `t("parkho.passed", { passed: 7546, total: 7547 })` — the numbers come from
 * the engine and are substituted after lookup, so no translated string ever
 * contains a figure the model could have reworded.
 */
export function makeT(lang: string) {
  const bundle = BUNDLES[lang];
  const rtl = getLanguage(lang)?.dir === "rtl";
  return function t(key: StringKey, vars?: Record<string, string | number>): string {
    const template = bundle?.[key] ?? SOURCE[key];
    const text = vars ? fill(template, vars) : template;
    // English that falls through into a right-to-left panel keeps its own
    // direction, or its full stop lands at the wrong end of the line.
    return rtl && template === SOURCE[key] ? `\u2066${text}\u2069` : text;
  };
}

export type T = ReturnType<typeof makeT>;

/**
 * Keeps "[0, 3]" reading as 0 then 3 inside Urdu and Kashmiri.
 *
 * In a right-to-left line the browser lays the two numbers out as separate
 * words, so the pair shows up as "[3 ,0]" and a booking appears to end before
 * it starts. Isolating each pair keeps it the way the question writes it.
 */
export function keepPairs(text: string): string {
  if (!/[\u0600-\u06FF]/.test(text)) return text;
  return text.replace(/[[(]\s*\d+(?:\s*[,\u060C]\s*\d+)+\s*[\])]/g, "\u2066$&\u2069");
}
