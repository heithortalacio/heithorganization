import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatDueLabel, fromDateTimeInputs, toDateTimeInputs } from "../format";

describe("formatDueLabel", () => {
  const now = new Date(2026, 11, 2, 10, 0); // Wed, 2 Dec 2026, local time

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(now);
  });
  afterEach(() => vi.useRealTimers());

  it("uses relative words around today", () => {
    expect(formatDueLabel(new Date(2026, 11, 2, 18, 0).toISOString(), now)).toBe("Hoje, 18:00");
    expect(formatDueLabel(new Date(2026, 11, 3, 9, 5).toISOString(), now)).toBe("Amanhã, 09:05");
    expect(formatDueLabel(new Date(2026, 11, 1, 9, 0).toISOString(), now)).toBe("Ontem, 09:00");
  });

  it("shows the weekday this year and the year otherwise", () => {
    expect(formatDueLabel(new Date(2026, 11, 10, 9, 0).toISOString(), now)).toBe("quinta, 10 dez");
    expect(formatDueLabel(new Date(2027, 2, 5, 9, 0).toISOString(), now)).toBe("5 mar 2027");
  });
});

describe("date/time inputs", () => {
  it("round-trips local date and time", () => {
    const iso = fromDateTimeInputs("2027-01-15", "14:30")!;
    expect(toDateTimeInputs(iso)).toEqual({ date: "2027-01-15", time: "14:30" });
  });

  it("defaults the time to 09:00 and handles empty dates", () => {
    expect(toDateTimeInputs(fromDateTimeInputs("2027-01-15", ""))).toEqual({ date: "2027-01-15", time: "09:00" });
    expect(fromDateTimeInputs("", "10:00")).toBeNull();
    expect(toDateTimeInputs(null)).toEqual({ date: "", time: "" });
  });
});
