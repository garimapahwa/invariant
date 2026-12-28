import { describe, expect, it } from "vitest";
import {
  chaiQuestion as Q,
  countFailuresOnGenerated,
  smallestFailureOnGenerated,
  testRule,
  type ChaiCase,
  type SortRule,
} from "../src/index.js";

const rule = (key: string, direction: "asc" | "desc"): SortRule => ({
  kind: "sort",
  key,
  direction,
});

describe("Question B — the case suite", () => {
  it("generates every ordering of 1 to 4 different times from 1..5", () => {
    expect(Q.generateCases()).toHaveLength(205);
  });

  it("numbers arrivals from 0 in the order given", () => {
    for (const c of Q.generateCases()) {
      expect(c.map((o) => o.arrival)).toEqual(c.map((_, i) => i));
    }
  });

  it("never repeats a time inside a case", () => {
    for (const c of Q.generateCases()) {
      expect(new Set(c.map((o) => o.time)).size).toBe(c.length);
    }
  });
});

describe("Question B — how each idea fares across all 205 cases", () => {
  const table: [string, SortRule, number][] = [
    ["first come, first served", rule("arrival", "asc"), 175],
    ["longest order first", rule("time", "desc"), 200],
    ["quickest order first", rule("time", "asc"), 0],
  ];

  for (const [name, r, expected] of table) {
    it(`${name} loses on ${expected} cases`, () => {
      expect(countFailuresOnGenerated(Q, r)).toBe(expected);
    });
  }

  it("leaves exactly the already-sorted queues unbroken for arrival order", () => {
    // 205 cases, 30 of them already shortest-first — so 175 fail.
    const sorted = Q.generateCases().filter((c) =>
      c.every((o, i) => i === 0 || (c[i - 1] as { time: number }).time < o.time),
    );
    expect(sorted).toHaveLength(30);
    expect(205 - sorted.length).toBe(175);
  });
});

describe("Question B — the smallest case that breaks first-come-first-served", () => {
  it("is [2,1]", () => {
    const c = smallestFailureOnGenerated(Q, rule("arrival", "asc"));
    expect(c).toBeDefined();
    expect(Q.format(c as ChaiCase)).toBe("[2,1]");
  });

  it("waits 2 where 1 was possible", () => {
    const c = smallestFailureOnGenerated(Q, rule("arrival", "asc")) as ChaiCase;
    expect(Q.runRule(rule("arrival", "asc"), c).score).toBe(2);
    expect(Q.bruteForce(c).score).toBe(1);
  });

  it("explains the wait with engine numbers", () => {
    const c = smallestFailureOnGenerated(Q, rule("arrival", "asc")) as ChaiCase;
    const t = Q.runRule(rule("arrival", "asc"), c);
    expect(t.order).toEqual(["2", "1"]);
    expect(t.steps[0]?.note).toContain("waited 0");
    expect(t.steps[1]?.note).toContain("waited 2");
  });
});

describe("Question B — the full report", () => {
  it("cannot break quickest-first", () => {
    const report = testRule(Q, rule("time", "asc"));
    expect(report.status).toBe("not_broken_yet");
    expect(report.casesTested).toBe(205);
    expect(report.failureCount).toBe(0);
  });

  it("breaks first-come-first-served and shows the smallest case", () => {
    const report = testRule(Q, rule("arrival", "asc"));
    expect(report.status).toBe("broken");
    expect(report.failureCount).toBe(175);
    expect(report.casesPassed).toBe(30);
    expect(report.smallestFailure?.input).toBe("[2,1]");
    expect(report.smallestFailure?.yourOutput).toBe(2);
    expect(report.smallestFailure?.expected).toBe(1);
  });
});
