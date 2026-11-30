import { describe, expect, it } from "vitest";
import { filterByPeriod, isOverdue, periodRange } from "../period";
import { makeTask } from "./fixtures";

// Wednesday, 2 Dec 2026, 10:00 in São Paulo (UTC-3).
const now = new Date("2026-12-02T13:00:00.000Z");

describe("periodRange", () => {
  it("starts the week on Monday", () => {
    const range = periodRange({ kind: "week" }, now)!;
    expect(range.start.toISOString()).toBe("2026-11-30T03:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-07T02:59:59.999Z");
  });

  it("returns null for the 'all' view", () => {
    expect(periodRange({ kind: "all" }, now)).toBeNull();
  });

  it("covers whole days in a custom range", () => {
    const range = periodRange(
      { kind: "custom", from: new Date(2027, 0, 10, 15), to: new Date(2027, 0, 12, 8) },
      now,
    )!;
    expect(range.start).toEqual(new Date(2027, 0, 10, 0, 0, 0, 0));
    expect(range.end).toEqual(new Date(2027, 0, 12, 23, 59, 59, 999));
  });
});

describe("filterByPeriod", () => {
  const today = makeTask({ dueAt: "2026-12-02T20:00:00.000Z" });
  const nextMonth = makeTask({ dueAt: "2027-01-15T12:00:00.000Z" });
  const undated = makeTask({ dueAt: null });
  const lateTodo = makeTask({ dueAt: "2026-11-20T12:00:00.000Z" });
  const lateDone = makeTask({ dueAt: "2026-11-20T12:00:00.000Z", status: "done" });
  const all = [today, nextMonth, undated, lateTodo, lateDone];

  it("keeps everything in the 'all' view", () => {
    expect(filterByPeriod(all, { kind: "all" }, now)).toEqual(all);
  });

  it("keeps tasks due in the period plus unfinished late ones", () => {
    expect(filterByPeriod(all, { kind: "week" }, now)).toEqual([today, lateTodo]);
  });

  it("supports periods far in the future", () => {
    const january = { kind: "custom" as const, from: new Date(2027, 0, 1), to: new Date(2027, 0, 31) };
    expect(filterByPeriod(all, january, now)).toEqual([nextMonth, lateTodo]);
  });
});

describe("isOverdue", () => {
  it("is true only for unfinished tasks past their due date", () => {
    expect(isOverdue(makeTask({ dueAt: "2026-12-01T00:00:00.000Z" }), now)).toBe(true);
    expect(isOverdue(makeTask({ dueAt: "2026-12-01T00:00:00.000Z", status: "done" }), now)).toBe(false);
    expect(isOverdue(makeTask({ dueAt: "2026-12-03T00:00:00.000Z" }), now)).toBe(false);
    expect(isOverdue(makeTask({ dueAt: null }), now)).toBe(false);
  });
});
