import type { Task, TaskStatus } from "./types";

export function tasksInColumn(tasks: Task[], status: TaskStatus): Task[] {
  return tasks.filter((t) => t.status === status).sort((a, b) => a.position - b.position);
}

/**
 * Position for a task dropped at `index` in a column (the column must not
 * contain the moved task). Uses the midpoint between neighbours, so only the
 * moved task needs to be saved.
 */
export function positionAt(column: Task[], index: number): number {
  const before = column[index - 1]?.position;
  const after = column[index]?.position;
  if (before === undefined && after === undefined) return 1000;
  if (before === undefined) return after! - 1000;
  if (after === undefined) return before + 1000;
  return (before + after) / 2;
}

