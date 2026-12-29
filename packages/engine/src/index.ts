/**
 * @invariant/engine — the only thing that decides pass or fail.
 *
 * Pure TypeScript. No network, no AI, no randomness, no clock.
 */

export * from "./types.ts";
export * from "./combinatorics.ts";
export * from "./testRule.ts";

export {
  bookingsQuestion,
  overlaps,
  clashCounts,
  isBookingKey,
  type Booking,
  type BookingsCase,
  type BookingKey,
} from "./questions/bookings.ts";

export {
  chaiQuestion,
  isChaiKey,
  type Order,
  type ChaiCase,
  type ChaiKey,
} from "./questions/chai.ts";

export {
  deadlinesQuestion,
  isDeadlineKey,
  type Assignment,
  type DeadlinesCase,
  type DeadlineKey,
} from "./questions/deadlines.ts";

import { bookingsQuestion, type Booking, type BookingsCase } from "./questions/bookings.ts";
import { chaiQuestion, type ChaiCase } from "./questions/chai.ts";
import { deadlinesQuestion, type DeadlinesCase } from "./questions/deadlines.ts";
import type { Question } from "./types.ts";

export type QuestionId = "bookings" | "chai" | "deadlines";

/** Every question the engine can test an idea on. */
export const QUESTIONS = {
  bookings: bookingsQuestion,
  chai: chaiQuestion,
  deadlines: deadlinesQuestion,
} as const;

/**
 * A question with its case type erased, for looking one up by id.
 *
 * The `any` is deliberate and contained: a case value only ever travels from
 * one method of the same question straight back into another, so nothing can
 * mix a chai order up with a booking.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyQuestion = Question<any>;

export function getQuestion(id: string): AnyQuestion | undefined {
  return (QUESTIONS as Record<string, AnyQuestion>)[id];
}

/* ------------------------------------------------------------------ *
 * The Check step — one tiny example, answered as a single number.
 * ------------------------------------------------------------------ */

export interface CheckExample {
  questionId: QuestionId;
  /** "[0,3] [2,4] [3,5]" */
  input: string;
  /** What the student is asked for, e.g. "bookings kept". */
  asksFor: string;
  /** The engine's answer, computed — never typed in by hand. */
  answer: number;
}

const CHECK_CASES = {
  bookings: [
    { start: 0, end: 3 },
    { start: 2, end: 4 },
    { start: 3, end: 5 },
  ] satisfies BookingsCase,
  chai: [
    { time: 2, arrival: 0 },
    { time: 1, arrival: 1 },
  ] satisfies ChaiCase,
  deadlines: [
    { time: 1, deadline: 2 },
    { time: 2, deadline: 1 },
  ] satisfies DeadlinesCase,
} as const;

export function checkExample(id: QuestionId): CheckExample {
  switch (id) {
    case "bookings": {
      const c = CHECK_CASES.bookings as BookingsCase;
      return {
        questionId: id,
        input: bookingsQuestion.format(c),
        asksFor: bookingsQuestion.scoreLabel,
        answer: bookingsQuestion.bruteForce(c).score,
      };
    }
    case "chai": {
      const c = CHECK_CASES.chai as ChaiCase;
      return {
        questionId: id,
        input: chaiQuestion.format(c),
        asksFor: chaiQuestion.scoreLabel,
        answer: chaiQuestion.bruteForce(c).score,
      };
    }
    case "deadlines": {
      const c = CHECK_CASES.deadlines as DeadlinesCase;
      return {
        questionId: id,
        input: deadlinesQuestion.format(c),
        asksFor: deadlinesQuestion.scoreLabel,
        answer: deadlinesQuestion.bruteForce(c).score,
      };
    }
  }
}

/* ------------------------------------------------------------------ *
 * The extension's one testable question.
 * ------------------------------------------------------------------ */

/**
 * Non-overlapping Intervals asks for the fewest intervals to remove.
 * That is the same problem turned around: total − the most we can keep.
 * Touching ends do not count as overlapping, which matches Question A.
 */
export function minimumRemovals(intervals: readonly [number, number][]): number {
  const c: BookingsCase = intervals.map(([start, end]) => ({ start, end }));
  return c.length - bookingsQuestion.bruteForce(c).score;
}

/** The same, for a rule the student proposed rather than the best answer. */
export function removalsUnderRule(
  intervals: readonly [number, number][],
  key: string,
  direction: "asc" | "desc",
): number {
  const c: BookingsCase = intervals.map(([start, end]) => ({ start, end }));
  return c.length - bookingsQuestion.runRule({ kind: "sort", key, direction }, c).score;
}

/* ------------------------------------------------------------------ *
 * The reveal, once all three questions have been through a full round.
 * ------------------------------------------------------------------ */

export const SHORTEST_FIRST = { kind: "sort", key: "duration", direction: "asc" } as const;

/**
 * The point of the whole thing: one idea, three questions, three different
 * fates. Nothing here is hard-coded — the booleans come from the engine.
 */
export function theReveal(): {
  bookings: boolean;
  chai: boolean;
  deadlines: boolean;
  line: string;
} {
  const breaksBookings =
    bookingsQuestion.generateCases().some((c) => {
      const r = bookingsQuestion.runRule({ kind: "sort", key: "duration", direction: "asc" }, c);
      return r.score < bookingsQuestion.bruteForce(c).score;
    });
  const breaksChai = chaiQuestion.generateCases().some((c) => {
    const r = chaiQuestion.runRule({ kind: "sort", key: "time", direction: "asc" }, c);
    return r.score > chaiQuestion.bruteForce(c).score;
  });
  const breaksDeadlines = deadlinesQuestion.generateCases().some((c) => {
    const r = deadlinesQuestion.runRule({ kind: "sort", key: "time", direction: "asc" }, c);
    return r.score > deadlinesQuestion.bruteForce(c).score;
  });

  return {
    bookings: breaksBookings,
    chai: breaksChai,
    deadlines: breaksDeadlines,
    line: "\"Shortest first\" breaks the ground bookings and the assignments. At the chai stall nothing broke it. Same sentence, three questions, three different fates — that is the whole point.",
  };
}

export type { Booking as Interval };
