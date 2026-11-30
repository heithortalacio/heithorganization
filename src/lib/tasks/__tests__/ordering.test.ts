import { describe, expect, it } from "vitest";
import { positionAt, tasksInColumn } from "../ordering";
import { makeTask } from "./fixtures";

describe("tasksInColumn", () => {
  it("returns the column's tasks sorted by position", () => {
    const a = makeTask({ status: "todo", position: 3000 });
    const b = makeTask({ status: "doing", position: 1000 });
    const c = makeTask({ status: "todo", position: 1000 });
    expect(tasksInColumn([a, b, c], "todo")).toEqual([c, a]);
  });
});

describe("positionAt", () => {
  const column = [makeTask({ position: 1000 }), makeTask({ position: 2000 })];

  it("handles an empty column", () => {
    expect(positionAt([], 0)).toBe(1000);
  });

  it("places a task before the first one", () => {
    expect(positionAt(column, 0)).toBe(0);
  });

  it("places a task between two others", () => {
    expect(positionAt(column, 1)).toBe(1500);
  });

  it("places a task after the last one", () => {
    expect(positionAt(column, 2)).toBe(3000);
  });
});
