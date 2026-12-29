import { describe, expect, it } from "vitest";
import {
  bookingsQuestion,
  chaiQuestion,
  checkExample,
  combinations,
  deadlinesQuestion,
  multisets,
  arrangements,
  theReveal,
} from "../src/index.ts";

describe("the reveal", () => {
  it("shortest-first breaks the bookings and the assignments, but not the chai stall", () => {
    const r = theReveal();
    expect(r.bookings).toBe(true);
    expect(r.deadlines).toBe(true);
    expect(r.chai).toBe(false);
  });

  it("never calls the surviving rule correct or proved", () => {
    const line = theReveal().line.toLowerCase();
    for (const banned of ["accepted", "correct", "proved", "proven"]) {
      expect(line).not.toContain(banned);
    }
  });
});

describe("the Check step", () => {
  it("knows the bookings answer without being told it", () => {
    const e = checkExample("bookings");
    expect(e.input).toBe("[0,3] [2,4] [3,5]");
    expect(e.answer).toBe(2);
  });

  it("knows the chai answer", () => {
    const e = checkExample("chai");
    expect(e.input).toBe("[2,1]");
    expect(e.answer).toBe(1);
  });

  it("knows the assignments answer", () => {
    const e = checkExample("deadlines");
    expect(e.input).toBe("(1,2) (2,1)");
    expect(e.answer).toBe(1);
  });
});

describe("the engine is pure", () => {
  it("gives the same report twice", () => {
    const a = JSON.stringify(bookingsQuestion.bruteForce(bookingsQuestion.generateCases()[500]!));
    const b = JSON.stringify(bookingsQuestion.bruteForce(bookingsQuestion.generateCases()[500]!));
    expect(a).toBe(b);
  });

  it("does not mutate the case it is given", () => {
    const c = [
      { start: 3, end: 5 },
      { start: 0, end: 3 },
    ];
    const before = JSON.stringify(c);
    bookingsQuestion.runRule({ kind: "sort", key: "duration", direction: "asc" }, c);
    bookingsQuestion.bruteForce(c);
    expect(JSON.stringify(c)).toBe(before);
  });

  it("leaves the chai and deadline cases alone too", () => {
    const chai = [
      { time: 3, arrival: 0 },
      { time: 1, arrival: 1 },
    ];
    const dl = [
      { time: 3, deadline: 4 },
      { time: 1, deadline: 2 },
    ];
    const a = JSON.stringify(chai);
    const b = JSON.stringify(dl);
    chaiQuestion.runRule({ kind: "sort", key: "time", direction: "asc" }, chai);
    chaiQuestion.bruteForce(chai);
    deadlinesQuestion.runRule({ kind: "sort", key: "time", direction: "asc" }, dl);
    deadlinesQuestion.bruteForce(dl);
    expect(JSON.stringify(chai)).toBe(a);
    expect(JSON.stringify(dl)).toBe(b);
  });
});

describe("combinatorics", () => {
  it("counts subsets", () => {
    expect(combinations([1, 2, 3, 4, 5], 2)).toHaveLength(10);
    expect(combinations([1, 2, 3], 4)).toHaveLength(0);
  });

  it("counts multisets with repeats", () => {
    // C(n+k-1, k) — 3 kinds taken 2 at a time with repeats is 6.
    expect(multisets([1, 2, 3], 2)).toHaveLength(6);
  });

  it("counts ordered arrangements", () => {
    // P(5,2) = 20
    expect(arrangements([1, 2, 3, 4, 5], 2)).toHaveLength(20);
  });
});
