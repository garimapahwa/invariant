/**
 * Our own questions, written from scratch.
 *
 * Nobody else's wording, numbers or framing. The English stays on the page —
 * that is the whole point of the product — and the voice retells it.
 *
 * `example` is a fixed worked example whose answer comes from the engine. It is
 * handed to the model so the retelling never has to invent a number.
 */

import { QUESTIONS, checkExample, type QuestionId } from "@invariant/engine";

export interface DemoQuestion {
  id: QuestionId;
  number: number;
  title: string;
  /** Shown on the page, in English, always. */
  text: string;
  /** A worked example with an engine-computed answer. */
  example: { input: string; answer: number; asksFor: string };
  constraints: string[];
}

function exampleFor(id: QuestionId) {
  const e = checkExample(id);
  return { input: e.input, answer: e.answer, asksFor: e.asksFor };
}

export const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    id: "bookings",
    number: 1,
    title: "The ground booking list",
    text: `Your college has one football ground and a long list of booking requests for Saturday.

Each request is written as a start time and an end time, like [2, 5], meaning a team wants the ground from 2 o'clock until 5 o'clock.

Two requests clash if they share any part of the day. A request that ends exactly when another begins does not clash — [0, 4] and [4, 8] are both fine, because the first team walks off as the second walks on.

You cannot change anybody's timing. You can only say yes or no to each request.

Return the largest number of requests you can say yes to.`,
    example: exampleFor("bookings"),
    constraints: [
      "1 to 4 requests in the examples here, though the idea should hold for any number",
      "Start and end are whole hours from 0 to 6",
      "A request always ends after it starts",
      "Touching ends do not clash",
    ],
  },
  {
    id: "chai",
    number: 2,
    title: "The chai stall queue",
    text: `There is one kettle at the chai stall and a queue of orders waiting.

Each order takes a certain number of minutes to make, and only one order can be made at a time. The list is given in the order people turned up.

Everybody in the queue is waiting from right now until their own order is started. If an order is started after 7 minutes, that person waited 7 minutes, no matter how long their own chai then takes.

You may serve the orders in any order you like.

Return the smallest total waiting time, added up across everyone in the queue.`,
    example: exampleFor("chai"),
    constraints: [
      "1 to 4 orders",
      "Each order takes a whole number of minutes from 1 to 5",
      "No two orders in a queue take the same time",
      "Waiting is counted before an order starts, not after it finishes",
    ],
  },
  {
    id: "deadlines",
    number: 3,
    title: "The assignment pile",
    text: `You have a pile of assignments and one evening to do them in.

Each assignment is given as (time, deadline): how many hours it takes you, and the hour it is due. You start at hour 0, do one assignment at a time, and never stop halfway.

If you finish an assignment after its deadline, it is late by the difference. If you finish it early, it is not late at all — being early earns you nothing.

You may do them in any order.

Return the smallest possible value of the worst lateness across the whole pile.`,
    example: exampleFor("deadlines"),
    constraints: [
      "1 to 3 assignments",
      "Each takes a whole number of hours from 1 to 4",
      "Each deadline is a whole hour from 1 to 8",
      "Two assignments can be identical",
      "Lateness is never negative",
    ],
  },
];

export function getDemoQuestion(id: string): DemoQuestion | undefined {
  return DEMO_QUESTIONS.find((q) => q.id === id);
}

/** The keys a question's rules may sort on, for the rule prompt's schema. */
/**
 * What each key means, for the model that reads a student's idea.
 *
 * Given only the names, "do the smallest assignment first" matched none of
 * `time, deadline, slack`, and our own sample idea came back as one we cannot
 * run. The engine keeps the keys; this only says them in words.
 */
const KEY_MEANINGS: Record<string, { item: string; keys: Record<string, string> }> = {
  bookings: {
    item: "a booking of the ground, with a start time and an end time",
    keys: {
      duration: "how long the booking is. asc = shortest or smallest booking first, desc = longest or biggest first",
      start: "when it starts. asc = the one that starts earliest first, desc = the one that starts last first",
      end: "when it ends. asc = the one that finishes earliest first, desc = the one that finishes last first",
      clashes: "how many other bookings it clashes with. asc = fewest clashes first, desc = most clashes first",
    },
  },
  chai: {
    item: "a chai order, which takes some minutes to make",
    keys: {
      time: "how many minutes it takes to make. asc = quickest, shortest, smallest or least time first, desc = longest, biggest or most time first",
      arrival: "the order people turned up in. asc = first come, first served, desc = whoever came last first",
    },
  },
  deadlines: {
    item: "an assignment, which takes some hours and has a deadline",
    keys: {
      time: "how many hours it takes. asc = shortest, smallest, quickest or easiest assignment first, desc = longest, biggest or most time first",
      deadline: "when it is due. asc = earliest or nearest deadline first, desc = latest deadline first",
      slack: "spare time, which is the deadline minus the hours it takes. asc = least spare time first, desc = most spare time first",
    },
  },
};

export function keyGuide(id: string): { item: string; lines: string[] } {
  const known = KEY_MEANINGS[id];
  return {
    item: known?.item ?? "an item in the question",
    lines: keysFor(id).map((k) => `${k}: ${known?.keys[k] ?? k}`),
  };
}

export function keysFor(id: string): string[] {
  const q = (QUESTIONS as Record<string, { keys: readonly { id: string }[] }>)[id];
  return q ? q.keys.map((k) => k.id) : [];
}
