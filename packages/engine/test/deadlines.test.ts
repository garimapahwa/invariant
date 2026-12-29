import { describe, expect, it } from "vitest";
import {
  countFailuresOnGenerated,
  deadlinesQuestion as Q,
  smallestFailureOnGenerated,
  testRule,
  type DeadlinesCase,
  type SortRule,
} from "../src/index.ts";

const rule = (key: string, direction: "asc" | "desc"): SortRule => ({
  kind: "sort",
  key,
  direction,
});

describe("Question C — the case suite", () => {
  it("generates every group of 1 to 3 with repeats, time 1..4 and deadline 1..8", () => {
    expect(Q.generateCases()).toHaveLength(6544);
  });

  it("stays inside the stated bounds", () => {
    for (const c of Q.generateCases()) {
      for (const a of c) {
        expect(a.time).toBeGreaterThanOrEqual(1);
        expect(a.time).toBeLessThanOrEqual(4);
        expect(a.deadline).toBeGreaterThanOrEqual(1);
        expect(a.deadline).toBeLessThanOrEqual(8);
      }
    }
  });

  it("allows repeats", () => {
    const repeated = Q.generateCases().filter(
      (c) => c.length === 2 && c[0]?.time === c[1]?.time && c[0]?.deadline === c[1]?.deadline,
    );
    expect(repeated.length).toBe(32);
  });
});

describe("Question C — lateness", () => {
  it("is never negative — early is not credit", () => {
    const c: DeadlinesCase = [{ time: 1, deadline: 8 }];
    expect(Q.bruteForce(c).score).toBe(0);
  });

  it("is measured from when the assignment is finished", () => {
    const c: DeadlinesCase = [
      { time: 2, deadline: 1 },
      { time: 1, deadline: 2 },
    ];
    // (2,1) done at 2 → late 1. (1,2) done at 3 → late 1. Worst = 1.
    expect(Q.runRule(rule("deadline", "asc"), c).score).toBe(1);
  });
});

describe("Question C — how each idea fares across all 6,544 cases", () => {
  const table: [string, SortRule, number][] = [
    ["shortest assignment first", rule("time", "asc"), 3022],
    ["longest assignment first", rule("time", "desc"), 3304],
    ["least spare time first", rule("slack", "asc"), 570],
    ["earliest deadline first", rule("deadline", "asc"), 0],
  ];

  for (const [name, r, expected] of table) {
    it(`${name} loses on ${expected} cases`, () => {
      expect(countFailuresOnGenerated(Q, r)).toBe(expected);
    });
  }
});

describe("Question C — the smallest case that breaks shortest-first", () => {
  it("is (1,2) (2,1)", () => {
    const c = smallestFailureOnGenerated(Q, rule("time", "asc"));
    expect(c).toBeDefined();
    expect(Q.format(c as DeadlinesCase)).toBe("(1,2) (2,1)");
  });

  it("is late by 2 where 1 was possible", () => {
    const c = smallestFailureOnGenerated(Q, rule("time", "asc")) as DeadlinesCase;
    expect(Q.runRule(rule("time", "asc"), c).score).toBe(2);
    expect(Q.bruteForce(c).score).toBe(1);
  });

  it("shows the lateness on the step that caused it", () => {
    const c = smallestFailureOnGenerated(Q, rule("time", "asc")) as DeadlinesCase;
    const t = Q.runRule(rule("time", "asc"), c);
    expect(t.order).toEqual(["(1,2)", "(2,1)"]);
    expect(t.steps[0]?.note).toContain("on time");
    expect(t.steps[1]?.note).toContain("late by 2");
  });
});

describe("Question C — the full report", () => {
  it("cannot break earliest-deadline-first", () => {
    const report = testRule(Q, rule("deadline", "asc"));
    expect(report.status).toBe("not_broken_yet");
    expect(report.casesTested).toBe(6544);
    expect(report.failureCount).toBe(0);
  });

  it("breaks shortest-first and shows the smallest case", () => {
    const report = testRule(Q, rule("time", "asc"));
    expect(report.status).toBe("broken");
    expect(report.failureCount).toBe(3022);
    expect(report.smallestFailure?.input).toBe("(1,2) (2,1)");
    expect(report.smallestFailure?.yourOutput).toBe(2);
    expect(report.smallestFailure?.expected).toBe(1);
  });
});
