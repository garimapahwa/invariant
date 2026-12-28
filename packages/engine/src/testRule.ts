/**
 * The judge.
 *
 * Runs a student's rule against every case a question generates, and reports
 * the smallest case where it loses. This is the only thing in the product that
 * decides pass or fail — the AI never does.
 */

import type { Failure, Question, Rule, RuleReport, SortRule } from "./types.js";

/** Did the rule lose to the best answer on this case? */
function lost(objective: "maximize" | "minimize", yours: number, best: number): boolean {
  return objective === "maximize" ? yours < best : yours > best;
}

/**
 * Fewest items first, then the smallest sum of the case's numbers, then
 * whichever reads lowest left to right. Fully deterministic.
 */
function isSmaller<TCase>(q: Question<TCase>, a: TCase, b: TCase): boolean {
  const sa = q.size(a);
  const sb = q.size(b);
  if (sa !== sb) return sa < sb;

  const na = q.numbers(a);
  const nb = q.numbers(b);
  const suma = na.reduce((x, y) => x + y, 0);
  const sumb = nb.reduce((x, y) => x + y, 0);
  if (suma !== sumb) return suma < sumb;

  const sortedA = [...na].sort((x, y) => x - y);
  const sortedB = [...nb].sort((x, y) => x - y);
  for (let i = 0; i < Math.min(sortedA.length, sortedB.length); i++) {
    const x = sortedA[i] as number;
    const y = sortedB[i] as number;
    if (x !== y) return x < y;
  }
  return false;
}

export function testRule<TCase>(q: Question<TCase>, rule: Rule): RuleReport {
  const base = { rule, questionId: q.id } as const;

  if (rule.kind === "unclear") {
    return {
      ...base,
      status: "unclear",
      question: rule.question,
      casesTested: 0,
      casesPassed: 0,
      failureCount: 0,
    };
  }

  if (rule.kind === "unsupported") {
    return { ...base, status: "unsupported", casesTested: 0, casesPassed: 0, failureCount: 0 };
  }

  const cases = [...q.generateCases(), ...q.extraCases()];

  if (rule.kind === "try_all") {
    // Trying every arrangement is the brute force, so it cannot lose. It just
    // costs too much. The note carries a real count from the largest case.
    const biggest = cases.reduce((a, b) => (q.size(b) > q.size(a) ? b : a), cases[0] as TCase);
    return {
      ...base,
      status: "slow_but_works",
      casesTested: cases.length,
      casesPassed: cases.length,
      failureCount: 0,
      costNote: q.tryAllCost(biggest),
    };
  }

  // A sort rule whose key this question does not have is left alone, never
  // nudged into the nearest key that happens to exist.
  const known = q.keys.some((k) => k.id === rule.key);
  if (!known) {
    return { ...base, status: "unsupported", casesTested: 0, casesPassed: 0, failureCount: 0 };
  }

  return testSortRule(q, rule, cases, base);
}

function testSortRule<TCase>(
  q: Question<TCase>,
  rule: SortRule,
  cases: TCase[],
  base: { rule: Rule; questionId: string },
): RuleReport {
  let failureCount = 0;
  let smallestCase: TCase | undefined;

  for (const c of cases) {
    const yours = q.runRule(rule, c);
    const best = q.bruteForce(c);
    if (!lost(q.objective, yours.score, best.score)) continue;

    failureCount++;
    if (smallestCase === undefined || isSmaller(q, c, smallestCase)) smallestCase = c;
  }

  if (smallestCase === undefined) {
    return {
      ...base,
      status: "not_broken_yet",
      casesTested: cases.length,
      casesPassed: cases.length,
      failureCount: 0,
    };
  }

  // Re-run the winner so the report carries its full traces for the animation.
  const yourTrace = q.runRule(rule, smallestCase);
  const bestTrace = q.bruteForce(smallestCase);
  const smallestFailure: Failure = {
    case: smallestCase,
    input: q.format(smallestCase),
    yourOutput: yourTrace.score,
    expected: bestTrace.score,
    yourTrace,
    bestTrace,
  };

  return {
    ...base,
    status: "broken",
    casesTested: cases.length,
    casesPassed: cases.length - failureCount,
    failureCount,
    smallestFailure,
  };
}

/**
 * Failure count over the generated suite only, leaving the extra cases out.
 * The published per-rule numbers are quoted against this set.
 */
export function countFailuresOnGenerated<TCase>(q: Question<TCase>, rule: SortRule): number {
  let n = 0;
  for (const c of q.generateCases()) {
    if (lost(q.objective, q.runRule(rule, c).score, q.bruteForce(c).score)) n++;
  }
  return n;
}

/**
 * The smallest failing case over the generated suite only.
 * Same ordering as `testRule`: fewest items, then smallest sum.
 */
export function smallestFailureOnGenerated<TCase>(
  q: Question<TCase>,
  rule: SortRule,
): TCase | undefined {
  let smallest: TCase | undefined;
  for (const c of q.generateCases()) {
    if (!lost(q.objective, q.runRule(rule, c).score, q.bruteForce(c).score)) continue;
    if (smallest === undefined || isSmaller(q, c, smallest)) smallest = c;
  }
  return smallest;
}
