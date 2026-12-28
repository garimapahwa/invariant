/**
 * Question A — ground bookings.
 *
 * One ground, a list of requested bookings. Take them in the rule's order and
 * keep a booking whenever it does not clash with one already kept. Fit the most
 * matches in.
 *
 * Touching ends do not clash: a booking ending at 4 and one starting at 4 both fit.
 *
 * This is also the engine behind the extension's one testable question
 * (Non-overlapping Intervals): there the answer is
 *   total bookings − the most we can keep.
 */

import type { Question, SortRule, Step, Trace } from "../types.js";
import { combinationsRange, subsets } from "../combinatorics.js";

export interface Booking {
  start: number;
  end: number;
}

/** The case is a set of distinct bookings. */
export type BookingsCase = Booking[];

/** Touching ends do not overlap. */
export function overlaps(a: Booking, b: Booking): boolean {
  return a.start < b.end && b.start < a.end;
}

export function label(b: Booking): string {
  return `[${b.start},${b.end}]`;
}

/**
 * How many other bookings in this case each booking clashes with.
 * Counted once, up front — never recomputed as bookings get picked.
 */
export function clashCounts(c: BookingsCase): Map<Booking, number> {
  const m = new Map<Booking, number>();
  for (const a of c) {
    let n = 0;
    for (const b of c) if (a !== b && overlaps(a, b)) n++;
    m.set(a, n);
  }
  return m;
}

const KEY_IDS = ["duration", "start", "end", "clashes"] as const;
export type BookingKey = (typeof KEY_IDS)[number];

function keyValue(key: string, b: Booking, clashes: Map<Booking, number>): number {
  switch (key) {
    case "duration":
      return b.end - b.start;
    case "start":
      return b.start;
    case "end":
      return b.end;
    case "clashes":
      return clashes.get(b) ?? 0;
    default:
      throw new Error(`bookings: unknown key "${key}"`);
  }
}

export function isBookingKey(key: string): key is BookingKey {
  return (KEY_IDS as readonly string[]).includes(key);
}

/**
 * Ties: earlier start — or earlier end when the key being sorted on is start.
 * Bookings in a case are distinct, so this is a total order either way.
 */
function compare(rule: SortRule, a: Booking, b: Booking, clashes: Map<Booking, number>): number {
  const va = keyValue(rule.key, a, clashes);
  const vb = keyValue(rule.key, b, clashes);
  const primary = rule.direction === "asc" ? va - vb : vb - va;
  if (primary !== 0) return primary;

  if (rule.key === "start") {
    if (a.end !== b.end) return a.end - b.end;
    return a.start - b.start;
  }
  if (a.start !== b.start) return a.start - b.start;
  return a.end - b.end;
}

function runRule(rule: SortRule, c: BookingsCase): Trace {
  const clashes = clashCounts(c);
  const order = [...c].sort((a, b) => compare(rule, a, b, clashes));

  const kept: Booking[] = [];
  const steps: Step[] = [];

  order.forEach((b, index) => {
    const blocker = kept.find((k) => overlaps(k, b));
    if (blocker === undefined) {
      kept.push(b);
      steps.push({
        index,
        item: b,
        itemLabel: label(b),
        kept: true,
        note: `kept — nothing booked yet between ${b.start} and ${b.end}`,
        runningScore: kept.length,
      });
    } else {
      steps.push({
        index,
        item: b,
        itemLabel: label(b),
        kept: false,
        note: `skipped — clashes with ${label(blocker)}`,
        runningScore: kept.length,
      });
    }
  });

  return { score: kept.length, steps, order: order.map(label) };
}

/**
 * Exhaustive: every subset, keep the largest that has no clash inside it.
 * Among equally large winners, the one that reads lowest left to right.
 */
function bruteForce(c: BookingsCase): Trace {
  let best: Booking[] = [];
  let bestFlat: number[] = [];

  for (const pick of subsets(c)) {
    if (pick.length < best.length) continue;

    let ok = true;
    for (let i = 0; i < pick.length && ok; i++) {
      for (let j = i + 1; j < pick.length; j++) {
        if (overlaps(pick[i] as Booking, pick[j] as Booking)) {
          ok = false;
          break;
        }
      }
    }
    if (!ok) continue;

    const sorted = [...pick].sort((a, b) => a.start - b.start || a.end - b.end);
    const flat = sorted.flatMap((b) => [b.start, b.end]);
    if (pick.length > best.length || lexLess(flat, bestFlat)) {
      best = sorted;
      bestFlat = flat;
    }
  }

  const steps: Step[] = best.map((b, index) => ({
    index,
    item: b,
    itemLabel: label(b),
    kept: true,
    note: `kept — ${b.start} to ${b.end}`,
    runningScore: index + 1,
  }));

  return { score: best.length, steps, order: best.map(label) };
}

function lexLess(a: number[], b: number[]): boolean {
  if (b.length === 0) return false;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const ai = a[i] as number;
    const bi = b[i] as number;
    if (ai !== bi) return ai < bi;
  }
  return a.length < b.length;
}

/**
 * Every set of 1 to 4 different bookings with whole-number times from 0 to 6.
 * 21 possible bookings → C(21,1..4) → 7,546 cases.
 */
function generateCases(): BookingsCase[] {
  const all: Booking[] = [];
  for (let start = 0; start <= 6; start++) {
    for (let end = start + 1; end <= 6; end++) all.push({ start, end });
  }
  return combinationsRange(all, 1, 4);
}

/**
 * Bigger than the generator reaches, and kept because the small cases let
 * "fewest clashes first" through: here it keeps 3 where 4 fit.
 */
function extraCases(): BookingsCase[] {
  const hard: BookingsCase = [
    { start: 0, end: 4 },
    { start: 4, end: 8 },
    { start: 8, end: 12 },
    { start: 12, end: 16 },
    { start: 6, end: 10 },
    { start: 2, end: 5 },
    { start: 3, end: 5 },
    { start: 3, end: 6 },
    { start: 11, end: 13 },
    { start: 10, end: 13 },
    { start: 11, end: 14 },
  ];
  return [hard];
}

export const bookingsQuestion: Question<BookingsCase> = {
  id: "bookings",
  title: "The ground booking list",
  objective: "maximize",
  scoreLabel: "bookings kept",
  keys: [
    { id: "duration", label: "shortest booking first" },
    { id: "start", label: "earliest start first" },
    { id: "end", label: "earliest end first" },
    { id: "clashes", label: "fewest clashes first" },
  ],
  generateCases,
  extraCases,
  runRule,
  bruteForce,
  size: (c) => c.length,
  numbers: (c) => c.flatMap((b) => [b.start, b.end]),
  format: (c) => c.map(label).join(" "),
  tryAllCost: (c) =>
    `with ${c.length} bookings, trying every group means ${2 ** c.length} combinations to check`,
};
