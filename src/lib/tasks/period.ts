import {
  endOfDay,
  endOfMonth,
  endOfWeek,
  isWithinInterval,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import type { Task } from "./types";

export type Period =
  | { kind: "all" }
  | { kind: "today" }
  | { kind: "week" }
  | { kind: "month" }
  | { kind: "custom"; from: Date; to: Date };

export const PERIOD_LABELS: Record<Period["kind"], string> = {
  all: "Tudo",
  today: "Hoje",
  week: "Esta semana",
  month: "Este mês",
  custom: "Personalizado",
};

/** Weeks start on Monday, as is usual in Brazil. */
const WEEK_OPTIONS = { weekStartsOn: 1 } as const;

export function periodRange(period: Period, now: Date): { start: Date; end: Date } | null {
  switch (period.kind) {
    case "all":
      return null;
    case "today":
      return { start: startOfDay(now), end: endOfDay(now) };
    case "week":
      return { start: startOfWeek(now, WEEK_OPTIONS), end: endOfWeek(now, WEEK_OPTIONS) };
    case "month":
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case "custom":
      return { start: startOfDay(period.from), end: endOfDay(period.to) };
  }
}

export function isOverdue(task: Task, now: Date): boolean {
  return task.status !== "done" && task.dueAt !== null && new Date(task.dueAt) < now;
}

/**
 * Keeps the tasks due inside the period. Unfinished overdue tasks are always
 * kept, so nothing late silently disappears from the board. Tasks without a
 * due date only show up in the "all" view.
 */
export function filterByPeriod(tasks: Task[], period: Period, now: Date): Task[] {
  const range = periodRange(period, now);
  if (!range) return tasks;

  return tasks.filter((task) => {
    if (!task.dueAt) return false;
    const due = new Date(task.dueAt);
    if (isWithinInterval(due, range)) return true;
    return isOverdue(task, now) && due < range.start;
  });
}
