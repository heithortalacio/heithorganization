import type { SupabaseClient } from "@supabase/supabase-js";
import type { TaskRepository } from "./repository";
import type { Task, TaskDraft, TaskPatch } from "./types";

/** Row shape of `public.tasks` (see supabase/migrations). */
export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  status: Task["status"];
  priority: Task["priority"];
  due_at: string | null;
  remind_minutes_before: number | null;
  position: number;
  created_at: string;
  completed_at: string | null;
}

const COLUMNS =
  "id,title,description,status,priority,due_at,remind_minutes_before,position,created_at,completed_at";

export function fromRow(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueAt: row.due_at,
    remindMinutesBefore: row.remind_minutes_before,
    position: row.position,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

export function toRow(patch: TaskPatch): Partial<TaskRow> {
  const row: Partial<TaskRow> = {};
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.priority !== undefined) row.priority = patch.priority;
  if (patch.dueAt !== undefined) row.due_at = patch.dueAt;
  if (patch.remindMinutesBefore !== undefined) row.remind_minutes_before = patch.remindMinutesBefore;
  if (patch.position !== undefined) row.position = patch.position;
  if (patch.completedAt !== undefined) row.completed_at = patch.completedAt;
  return row;
}

/** Row Level Security scopes every query to the signed-in user. */
export class SupabaseTaskRepository implements TaskRepository {
  constructor(private readonly client: SupabaseClient) {}

  async list(): Promise<Task[]> {
    const { data, error } = await this.client.from("tasks").select(COLUMNS).order("position");
    if (error) throw error;
    return (data as TaskRow[]).map(fromRow);
  }

  async create(draft: TaskDraft, position: number): Promise<Task> {
    const { data, error } = await this.client
      .from("tasks")
      .insert(toRow({ status: "todo", ...draft, position }))
      .select(COLUMNS)
      .single();
    if (error) throw error;
    return fromRow(data as TaskRow);
  }

  async update(id: string, patch: TaskPatch): Promise<Task> {
    const { data, error } = await this.client
      .from("tasks")
      .update(toRow(patch))
      .eq("id", id)
      .select(COLUMNS)
      .single();
    if (error) throw error;
    return fromRow(data as TaskRow);
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.client.from("tasks").delete().eq("id", id);
    if (error) throw error;
  }
}
