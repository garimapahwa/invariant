/**
 * Shared engine types.
 *
 * The engine is pure: no network, no AI, no randomness, no clock. Given a rule
 * and a question it returns the same verdict every time. The AI upstream may
 * only turn a sentence into a `Rule`; it never decides pass or fail.
 */

export type SortDirection = "asc" | "desc";

/**
 * What a student's approach is reduced to.
 *
 * `unclear` and `unsupported` are first-class on purpose: an idea that does not
 * fit the sort/try-all shape must never be bent into one that does.
 */
export type Rule =
  | { kind: "sort"; key: string; direction: SortDirection }
  | { kind: "try_all" }
  | { kind: "unclear"; question: string }
  | { kind: "unsupported" };

export type SortRule = Extract<Rule, { kind: "sort" }>;

/** One move the rule made, for the side-by-side animation. */
export interface Step {
  index: number;
  /** The item this step acted on, as the question models it. */
  item: unknown;
  /** Short display label, e.g. "[0,3]" or "(1,2)". */
  itemLabel: string;
  /** Did it make the final answer? Always true where a question keeps everything. */
  kept: boolean;
  /** Plain words for what happened. Built from engine numbers, never from AI. */
  note: string;
  /** The score after this step. */
  runningScore: number;
}

/** A full run of one rule (or of the brute force) over one case. */
export interface Trace {
  /** The number being compared. Its meaning is the question's `scoreLabel`. */
  score: number;
  steps: Step[];
  /** The chosen arrangement, in order, as display labels. */
  order: string[];
}

export type Objective = "maximize" | "minimize";

export interface SortKey {
  /** Stable id used by the rule, e.g. "duration". */
  id: string;
  /** How a student might say it, used by the panel and the eval set. */
  label: string;
}

/**
 * A question the engine can test ideas on.
 *
 * `TCase` is whatever that question calls one test case.
 */
export interface Question<TCase> {
  id: string;
  /** Our own wording. Never a copy of anyone else's question text. */
  title: string;
  objective: Objective;
  /** What `Trace.score` counts, e.g. "bookings kept". */
  scoreLabel: string;
  keys: readonly SortKey[];
  /** Every case the rule is checked against. Deterministic and exhaustive. */
  generateCases(): TCase[];
  /**
   * Extra cases always run on top of the generated set — bigger than the
   * generator reaches, and kept because they break rules the small cases miss.
   */
  extraCases(): TCase[];
  /** Run the student's rule. */
  runRule(rule: SortRule, c: TCase): Trace;
  /** Exhaustive search for the true best. Never a clever shortcut. */
  bruteForce(c: TCase): Trace;
  /** How many items the case holds — first tiebreak when picking what to show. */
  size(c: TCase): number;
  /** Every number in the case — second tiebreak is their sum. */
  numbers(c: TCase): number[];
  /** Human-readable input, e.g. "[0,3] [2,4] [3,5]". */
  format(c: TCase): string;
  /** Why try_all gets slow, in plain words with real counts. */
  tryAllCost(c: TCase): string;
}

export type RuleStatus =
  /** The engine found a case where the rule loses to the best answer. */
  | "broken"
  /** No case in the suite broke it. Not a proof, and never called one. */
  | "not_broken_yet"
  /** Correct, but the cost grows too fast. */
  | "slow_but_works"
  /** We could not tell what the student meant. */
  | "unclear"
  /** A real idea the engine cannot run. Not forced into another shape. */
  | "unsupported";

export interface Failure {
  /** The case itself, for replaying the animation. */
  case: unknown;
  /** "[0,3] [2,4] [3,5]" */
  input: string;
  /** What the student's rule scored. */
  yourOutput: number;
  /** What the best answer scores. */
  expected: number;
  yourTrace: Trace;
  bestTrace: Trace;
}

export interface RuleReport {
  rule: Rule;
  questionId: string;
  status: RuleStatus;
  /** Total cases run, generated plus extra. */
  casesTested: number;
  /** casesTested − failureCount. Shown as "passed out of total". */
  casesPassed: number;
  failureCount: number;
  /**
   * The failing case with the fewest items, then the smallest sum of its
   * numbers, then lowest lexicographically. Absent when nothing broke.
   */
  smallestFailure?: Failure;
  /** Set for `unclear` — the question to put back to the student. */
  question?: string;
  /** Set for `slow_but_works` — the real cost, from the engine. */
  costNote?: string;
}
