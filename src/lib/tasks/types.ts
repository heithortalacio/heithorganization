export const TASK_STATUSES = ["todo", "doing", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: Priority;
  /** ISO 8601 timestamp, or null when the task has no due date. */
  dueAt: string | null;
  /** Minutes before `dueAt` to send a push reminder; null disables it. */
  remindMinutesBefore: number | null;
  /** Sort key inside a column. Lower comes first. */
  position: number;
  createdAt: string;
  completedAt: string | null;
}

export type TaskDraft = Pick<
  Task,
  "title" | "description" | "priority" | "dueAt" | "remindMinutesBefore"
> & { status?: TaskStatus };

export type TaskPatch = Partial<Omit<Task, "id" | "createdAt">>;

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "A fazer",
  doing: "Fazendo",
  done: "Feito",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
};

export const REMINDER_OPTIONS: { label: string; minutes: number | null }[] = [
  { label: "Sem lembrete", minutes: null },
  { label: "Na hora", minutes: 0 },
  { label: "15 min antes", minutes: 15 },
  { label: "1 hora antes", minutes: 60 },
  { label: "1 dia antes", minutes: 60 * 24 },
  { label: "1 semana antes", minutes: 60 * 24 * 7 },
];
