/**
 * Question C — assignments and deadlines.
 *
 * Each assignment is given as (time, deadline): how long it takes, and when it
 * is due. You do them one at a time, starting now. An assignment handed in
 * after its deadline is late by `finish − deadline`; handed in early it is late
 * by nothing.
 *
 * Make the worst lateness across all of them as small as possible.
 */

import type { Question, SortRule, Step, Trace } from "../types.ts";
import { multisetsRange, permutations } from "../combinatorics.ts";

export interface Assignment {
  time: number;
  deadline: number;
}

export type DeadlinesCase = Assignment[];

export function label(a: Assignment): string {
  return `(${a.time},${a.deadline})`;
}

const KEY_IDS = ["time", "deadline", "slack"] as const;
export type DeadlineKey = (typeof KEY_IDS)[number];

function keyValue(key: string, a: Assignment): number {
  switch (key) {
    case "time":
      return a.time;
    case "deadline":
      return a.deadline;
    case "slack":
      return a.deadline - a.time;
    default:
      throw new Error(`deadlines: unknown key "${key}"`);
  }
}

export function isDeadlineKey(key: string): key is DeadlineKey {
  return (KEY_IDS as readonly string[]).includes(key);
}

/**
 * Ties: earlier deadline — or shorter time when the key being sorted on is
 * deadline. Repeats are allowed here, so two identical assignments can tie
 * all the way down; either order gives the same answer.
 */
function compare(rule: SortRule, a: Assignment, b: Assignment): number {
  const va = keyValue(rule.key, a);
  const vb = keyValue(rule.key, b);
  const primary = rule.direction === "asc" ? va - vb : vb - va;
  if (primary !== 0) return primary;

  if (rule.key === "deadline") {
    if (a.time !== b.time) return a.time - b.time;
    return a.deadline - b.deadline;
  }
  if (a.deadline !== b.deadline) return a.deadline - b.deadline;
  return a.time - b.time;
}

/** The worst lateness over the whole run. */
function score(order: readonly Assignment[]): number {
  let finish = 0;
  let worst = 0;
  for (const a of order) {
    finish += a.time;
    const late = Math.max(0, finish - a.deadline);
    if (late > worst) worst = late;
  }
  return worst;
}

function traceOf(order: readonly Assignment[]): Trace {
  let finish = 0;
  let worst = 0;
  const steps: Step[] = order.map((a, index) => {
    finish += a.time;
    const late = Math.max(0, finish - a.deadline);
    if (late > worst) worst = late;
    return {
      index,
      item: a,
      itemLabel: label(a),
      kept: true,
      note:
        late === 0
          ? `done at ${finish}, due ${a.deadline} — on time`
          : `done at ${finish}, due ${a.deadline} — late by ${late}`,
      runningScore: worst,
    };
  });
  return { score: worst, steps, order: order.map(label) };
}

function runRule(rule: SortRule, c: DeadlinesCase): Trace {
  return traceOf([...c].sort((a, b) => compare(rule, a, b)));
}

/** Exhaustive over every order. Ties go to the earliest deadlines first. */
function bruteForce(c: DeadlinesCase): Trace {
  let best: Assignment[] | undefined;
  let bestScore = Infinity;

  for (const p of permutations(c)) {
    const s = score(p);
    if (s < bestScore) {
      best = p;
      bestScore = s;
      continue;
    }
    if (s === bestScore && best !== undefined && lexLess(p, best)) best = p;
  }

  return traceOf(best ?? []);
}

function lexLess(a: readonly Assignment[], b: readonly Assignment[]): boolean {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i] as Assignment;
    const y = b[i] as Assignment;
    if (x.deadline !== y.deadline) return x.deadline < y.deadline;
    if (x.time !== y.time) return x.time < y.time;
  }
  return false;
}

/**
 * Every group of 1 to 3 assignments, repeats allowed, time 1..4 and
 * deadline 1..8 — 32 kinds of assignment.
 * C(32,1) + C(33,2) + C(34,3) = 32 + 528 + 5,984 = 6,544 cases.
 */
function generateCases(): DeadlinesCase[] {
  const kinds: Assignment[] = [];
  for (let time = 1; time <= 4; time++) {
    for (let deadline = 1; deadline <= 8; deadline++) kinds.push({ time, deadline });
  }
  return multisetsRange(kinds, 1, 3);
}

function extraCases(): DeadlinesCase[] {
  return [];
}

export const deadlinesQuestion: Question<DeadlinesCase> = {
  id: "deadlines",
  title: "The assignment pile",
  objective: "minimize",
  scoreLabel: "worst lateness",
  keys: [
    { id: "time", label: "shortest assignment first" },
    { id: "deadline", label: "earliest deadline first" },
    { id: "slack", label: "least spare time first" },
  ],
  generateCases,
  extraCases,
  runRule,
  bruteForce,
  size: (c) => c.length,
  numbers: (c) => c.flatMap((a) => [a.time, a.deadline]),
  format: (c) => c.map(label).join(" "),
  tryAllCost: (c) =>
    `with ${c.length} assignments, trying every order means ${factorial(c.length)} arrangements to check`,
};

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
