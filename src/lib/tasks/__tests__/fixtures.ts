import type { Task } from "../types";

let counter = 0;

export function makeTask(overrides: Partial<Task> = {}): Task {
  counter++;
  return {
    id: `task-${counter}`,
    title: `Task ${counter}`,
    description: null,
    status: "todo",
    priority: "medium",
    dueAt: null,
    remindMinutesBefore: null,
    position: counter * 1000,
    createdAt: "2026-11-01T12:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}
