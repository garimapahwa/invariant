import { describe, expect, it } from "vitest";
import {
  bookingsQuestion as Q,
  clashCounts,
  countFailuresOnGenerated,
  minimumRemovals,
  overlaps,
  smallestFailureOnGenerated,
  testRule,
  type Booking,
  type BookingsCase,
  type SortRule,
} from "../src/index.ts";

const rule = (key: string, direction: "asc" | "desc"): SortRule => ({
  kind: "sort",
  key,
  direction,
});

const bk = (start: number, end: number): Booking => ({ start, end });

describe("Question A — overlap", () => {
  it("counts a real clash", () => {
    expect(overlaps(bk(0, 3), bk(2, 4))).toBe(true);
  });

  it("lets touching ends through", () => {
    expect(overlaps(bk(0, 4), bk(4, 8))).toBe(false);
    expect(overlaps(bk(4, 8), bk(0, 4))).toBe(false);
  });

  it("counts a fully nested booking as a clash", () => {
    expect(overlaps(bk(0, 10), bk(2, 3))).toBe(true);
  });
});

describe("Question A — the case suite", () => {
  it("generates every set of 1 to 4 different bookings over 0..6", () => {
    expect(Q.generateCases()).toHaveLength(7546);
  });

  it("holds only sets of 1 to 4", () => {
    const sizes = new Set(Q.generateCases().map((c) => c.length));
    expect([...sizes].sort()).toEqual([1, 2, 3, 4]);
  });

  it("never repeats a booking inside a case", () => {
    for (const c of Q.generateCases()) {
      const seen = new Set(c.map((b) => `${b.start},${b.end}`));
      expect(seen.size).toBe(c.length);
    }
  });
});

describe("Question A — how each idea fares across all 7,546 cases", () => {
  // Every number here comes from the brief. If one of these fails, the engine
  // is wrong — not the expectation.
  const table: [string, SortRule, number][] = [
    ["shortest booking first", rule("duration", "asc"), 38],
    ["earliest start first", rule("start", "asc"), 1060],
    ["longest booking first", rule("duration", "desc"), 3437],
    ["latest end first", rule("end", "desc"), 2958],
    ["earliest end first", rule("end", "asc"), 0],
    ["latest start first", rule("start", "desc"), 0],
    ["fewest clashes first", rule("clashes", "asc"), 0],
  ];

  for (const [name, r, expected] of table) {
    it(`${name} loses on ${expected} cases`, () => {
      expect(countFailuresOnGenerated(Q, r)).toBe(expected);
    });
  }
});

describe("Question A — the smallest case that breaks shortest-first", () => {
  it("is [0,3] [2,4] [3,5]", () => {
    const c = smallestFailureOnGenerated(Q, rule("duration", "asc"));
    expect(c).toBeDefined();
    expect(Q.format(c as BookingsCase)).toBe("[0,3] [2,4] [3,5]");
  });

  it("gets 1 where 2 fit", () => {
    const c = smallestFailureOnGenerated(Q, rule("duration", "asc")) as BookingsCase;
    expect(Q.runRule(rule("duration", "asc"), c).score).toBe(1);
    expect(Q.bruteForce(c).score).toBe(2);
  });

  it("skips both of the others because they clash with [2,4]", () => {
    const c = smallestFailureOnGenerated(Q, rule("duration", "asc")) as BookingsCase;
    const t = Q.runRule(rule("duration", "asc"), c);
    // Ties on duration go to the earlier start, so [2,4] is taken before [3,5].
    expect(t.order).toEqual(["[2,4]", "[3,5]", "[0,3]"]);
    expect(t.steps.filter((s) => s.kept).map((s) => s.itemLabel)).toEqual(["[2,4]"]);
    expect(t.steps[1]?.note).toContain("clashes with [2,4]");
  });

  it("packs [0,3] and [3,5] into the best answer, touching at 3", () => {
    const c = smallestFailureOnGenerated(Q, rule("duration", "asc")) as BookingsCase;
    expect(Q.bruteForce(c).order).toEqual(["[0,3]", "[3,5]"]);
  });
});

describe("Question A — the hard case the small sets miss", () => {
  const hard = Q.extraCases()[0] as BookingsCase;

  it("is the 11-booking case", () => {
    expect(Q.format(hard)).toBe(
      "[0,4] [4,8] [8,12] [12,16] [6,10] [2,5] [3,5] [3,6] [11,13] [10,13] [11,14]",
    );
  });

  it("gives fewest-clashes-first only 3, where 4 fit", () => {
    expect(Q.runRule(rule("clashes", "asc"), hard).score).toBe(3);
    expect(Q.bruteForce(hard).score).toBe(4);
  });

  it("counts clashes once, up front", () => {
    const counts = clashCounts(hard);
    // [6,10] touches only [4,8] and [8,12].
    expect(counts.get(hard[4] as Booking)).toBe(2);
    // [0,4] touches [2,5], [3,5] and [3,6] — not [4,8], which only touches it.
    expect(counts.get(hard[0] as Booking)).toBe(3);
  });

  it("is why fewest-clashes-first is reported as broken overall", () => {
    const report = testRule(Q, rule("clashes", "asc"));
    expect(report.status).toBe("broken");
    expect(report.failureCount).toBe(1);
    expect(report.casesTested).toBe(7547);
    expect(report.casesPassed).toBe(7546);
  });
});

describe("Question A — the full report", () => {
  it("marks earliest-end-first as not broken yet, never as correct", () => {
    const report = testRule(Q, rule("end", "asc"));
    expect(report.status).toBe("not_broken_yet");
    expect(report.failureCount).toBe(0);
    expect(report.casesTested).toBe(7547);
  });

  it("reports input, your output and expected for a broken rule", () => {
    const report = testRule(Q, rule("duration", "asc"));
    expect(report.status).toBe("broken");
    expect(report.smallestFailure?.input).toBe("[0,3] [2,4] [3,5]");
    expect(report.smallestFailure?.yourOutput).toBe(1);
    expect(report.smallestFailure?.expected).toBe(2);
    expect(report.casesPassed).toBe(report.casesTested - report.failureCount);
  });

  it("calls trying everything slow rather than wrong", () => {
    const report = testRule(Q, { kind: "try_all" });
    expect(report.status).toBe("slow_but_works");
    expect(report.failureCount).toBe(0);
    expect(report.costNote).toContain("2048");
  });

  it("leaves an unclear idea unclear", () => {
    const report = testRule(Q, { kind: "unclear", question: "Which end did you mean?" });
    expect(report.status).toBe("unclear");
    expect(report.question).toBe("Which end did you mean?");
  });

  it("never bends an unsupported idea into a key it does have", () => {
    expect(testRule(Q, { kind: "unsupported" }).status).toBe("unsupported");
    expect(testRule(Q, rule("colour", "asc")).status).toBe("unsupported");
  });
});

describe("Non-overlapping Intervals — the extension's one testable question", () => {
  it("is total minus the most we can keep", () => {
    expect(minimumRemovals([[1, 2], [2, 3], [3, 4], [1, 3]])).toBe(1);
    expect(minimumRemovals([[1, 2], [1, 2], [1, 2]])).toBe(2);
    expect(minimumRemovals([[1, 2], [2, 3]])).toBe(0);
  });

  it("treats touching ends as not overlapping", () => {
    expect(minimumRemovals([[0, 1], [1, 2], [2, 3]])).toBe(0);
  });
});
