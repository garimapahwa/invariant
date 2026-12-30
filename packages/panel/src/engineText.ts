/**
 * The engine's own words, in the student's language.
 *
 * The engine reports in English and stays that way: it is arithmetic and does
 * not know what a language is. The figures are read out of its line and put
 * into ours. A line this does not know is shown as the engine wrote it.
 */

import type { Rule } from "@invariant/engine";
import { hasString, makeT, SOURCE, type StringKey, type T } from "./strings/index";

const NOTES: [RegExp, StringKey, string[]][] = [
  [/^served first — waited 0$/, "note.first", []],
  [/^starts at \d+ — waited (\d+)$/, "note.waited", ["n"]],
  [/^done at (\d+), due (\d+) — on time$/, "note.onTime", ["at", "due"]],
  [/^done at (\d+), due (\d+) — late by (\d+)$/, "note.late", ["at", "due", "n"]],
  [/^kept — /, "note.kept", []],
  [/^skipped — clashes with (.+)$/, "note.skipped", ["x"]],
  [/^with (\d+) \w+, trying every \w+ means (\d+) \w+ to check$/, "note.cost", ["n", "m"]],
];

export function noteText(note: string, t: T): string {
  for (const [pattern, key, names] of NOTES) {
    const m = note.match(pattern);
    if (m) return t(key, Object.fromEntries(names.map((name, i) => [name, m[i + 1] as string])));
  }
  return note;
}

const SCORES: Record<string, StringKey> = {
  "bookings kept": "score.bookings",
  "total waiting time": "score.chai",
  "worst lateness": "score.deadlines",
};

export function scoreText(label: string, t: T): string {
  const key = SCORES[label];
  return key ? t(key) : label;
}

/** The line that reads a rule back, or null for one the engine cannot run. */
export function ruleKey(engineId: string, rule: Rule): StringKey | null {
  const key =
    rule.kind === "try_all"
      ? "rule.all"
      : rule.kind === "sort"
        ? `rule.${engineId}.${rule.key}.${rule.direction}`
        : null;
  return key !== null && key in SOURCE ? (key as StringKey) : null;
}

/**
 * The rule we understood, in the student's language.
 *
 * Built from the rule, never from what they typed. Showing them their own
 * sentence and asking "right?" hides the one thing worth checking, which is
 * whether "smallest first" was heard as "biggest first".
 *
 * `said` is Sarvam's translation, for the languages with no line of ours. It
 * only counts while the panel is still in the language it was made for.
 */
export function ruleWords(
  engineId: string,
  rule: Rule,
  lang: string,
  said?: { text: string; lang: string },
): string {
  const key = ruleKey(engineId, rule);
  if (key !== null && hasString(lang, key)) return makeT(lang)(key);
  if (said && said.lang === lang) return said.text;
  return key !== null ? makeT("en-IN")(key) : (said?.text ?? "");
}
