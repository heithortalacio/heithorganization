import type { Task, TaskDraft, TaskPatch } from "./types";

/**
 * Storage port for the board. The UI only talks to this interface, so the
 * same board runs on Supabase (signed in) or on localStorage (public demo).
 */
export interface TaskRepository {
  list(): Promise<Task[]>;
  create(draft: TaskDraft, position: number): Promise<Task>;
  update(id: string, patch: TaskPatch): Promise<Task>;
  remove(id: string): Promise<void>;
}

/** Fields that change when a task moves to another column. */
export function statusPatch(status: Task["status"], now: Date): TaskPatch {
  return { status, completedAt: status === "done" ? now.toISOString() : null };
}
