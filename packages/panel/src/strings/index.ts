/**
 * Interface text lookup.
 *
 * Everything was translated ahead of time by scripts/gen-ui-strings.mjs. A
 * language with no file falls back to English, key by key, so a half-finished
 * language shows English where it has to and its own words everywhere else —
 * never a blank.
 */

import { SOURCE, fill, type StringKey } from "./source";
import hiIN from "./generated/hi-IN.json";
import taIN from "./generated/ta-IN.json";

export type { StringKey } from "./source";
export { SOURCE, fill, STRING_KEYS } from "./source";

type Bundle = Partial<Record<StringKey, string>>;

/**
 * Generated bundles. Add a language here after running the generator for it;
 * missing languages are not an error, they just read in English.
 */
const BUNDLES: Record<string, Bundle> = {
  "hi-IN": hiIN as Bundle,
  "ta-IN": taIN as Bundle,
};

export function hasBundle(lang: string): boolean {
  return lang === "en-IN" || lang in BUNDLES;
}

/** Which languages actually have their own interface text right now. */
export function translatedLanguages(): string[] {
  return ["en-IN", ...Object.keys(BUNDLES)];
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
  return function t(key: StringKey, vars?: Record<string, string | number>): string {
    const template = bundle?.[key] ?? SOURCE[key];
    return vars ? fill(template, vars) : template;
  };
}

export type T = ReturnType<typeof makeT>;
