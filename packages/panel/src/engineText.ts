/**
 * The engine's own words, in the student's language.
 *
 * The engine reports in English and stays that way: it is arithmetic and does
 * not know what a language is. The figures are read out of its line and put
 * into ours. A line this does not know is shown as the engine wrote it.
 */

import type { StringKey, T } from "./strings/index";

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
