/**
 * Question B — the chai stall.
 *
 * Orders are waiting. One stove, one order at a time. Everybody standing in the
 * queue is waiting from now until their own order starts. Choose the order of
 * service so the total waiting time, added up over everyone, is as small as
 * possible.
 *
 * A case *is* an arrival order: the list as given is who turned up first.
 */

import type { Question, SortRule, Step, Trace } from "../types.ts";
import { arrangementsRange, permutations } from "../combinatorics.ts";

export interface Order {
  /** How long this order takes to make. */
  time: number;
  /** Position in the queue, 0 first. */
  arrival: number;
}

export type ChaiCase = Order[];

export function label(o: Order): string {
  return String(o.time);
}

const KEY_IDS = ["time", "arrival"] as const;
export type ChaiKey = (typeof KEY_IDS)[number];

function keyValue(key: string, o: Order): number {
  switch (key) {
    case "time":
      return o.time;
    case "arrival":
      return o.arrival;
    default:
      throw new Error(`chai: unknown key "${key}"`);
  }
}

export function isChaiKey(key: string): key is ChaiKey {
  return (KEY_IDS as readonly string[]).includes(key);
}

/** Times inside a case are distinct, so a tie can only come from equal keys. */
function compare(rule: SortRule, a: Order, b: Order): number {
  const va = keyValue(rule.key, a);
  const vb = keyValue(rule.key, b);
  const primary = rule.direction === "asc" ? va - vb : vb - va;
  if (primary !== 0) return primary;
  return a.arrival - b.arrival;
}

/** Total waiting time: each order waits for everything served before it. */
function score(order: readonly Order[]): number {
  let elapsed = 0;
  let total = 0;
  for (const o of order) {
    total += elapsed;
    elapsed += o.time;
  }
  return total;
}

function traceOf(order: readonly Order[]): Trace {
  let elapsed = 0;
  let total = 0;
  const steps: Step[] = order.map((o, index) => {
    const waited = elapsed;
    total += waited;
    elapsed += o.time;
    return {
      index,
      item: o,
      itemLabel: label(o),
      kept: true,
      note:
        waited === 0
          ? `served first — waited 0`
          : `starts at ${waited} — waited ${waited}`,
      runningScore: total,
    };
  });
  return { score: total, steps, order: order.map(label) };
}

function runRule(rule: SortRule, c: ChaiCase): Trace {
  return traceOf([...c].sort((a, b) => compare(rule, a, b)));
}

/** Exhaustive over every order of service. Ties go to the lowest times first. */
function bruteForce(c: ChaiCase): Trace {
  let best: Order[] | undefined;
  let bestScore = Infinity;

  for (const p of permutations(c)) {
    const s = score(p);
    if (s < bestScore) {
      best = p;
      bestScore = s;
      continue;
    }
    if (s === bestScore && best !== undefined && lexLessByTime(p, best)) best = p;
  }

  return traceOf(best ?? []);
}

function lexLessByTime(a: readonly Order[], b: readonly Order[]): boolean {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = (a[i] as Order).time;
    const y = (b[i] as Order).time;
    if (x !== y) return x < y;
  }
  return false;
}

/**
 * Every ordering of 1 to 4 different times drawn from 1..5.
 * P(5,1) + P(5,2) + P(5,3) + P(5,4) = 5 + 20 + 60 + 120 = 205 cases.
 */
function generateCases(): ChaiCase[] {
  const times = [1, 2, 3, 4, 5];
  return arrangementsRange(times, 1, 4).map((list) =>
    list.map((time, arrival) => ({ time, arrival })),
  );
}

function extraCases(): ChaiCase[] {
  return [];
}

export const chaiQuestion: Question<ChaiCase> = {
  id: "chai",
  title: "The chai stall queue",
  objective: "minimize",
  scoreLabel: "total waiting time",
  keys: [
    { id: "time", label: "quickest order first" },
    { id: "arrival", label: "first come, first served" },
  ],
  generateCases,
  extraCases,
  runRule,
  bruteForce,
  size: (c) => c.length,
  numbers: (c) => c.map((o) => o.time),
  format: (c) => `[${c.map((o) => o.time).join(",")}]`,
  tryAllCost: (c) =>
    `with ${c.length} orders, trying every order means ${factorial(c.length)} arrangements to check`,
};

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
