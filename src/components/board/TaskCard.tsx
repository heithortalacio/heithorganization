"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { Bell, CalendarClock, CheckCircle2 } from "lucide-react";
import { formatDueLabel } from "@/lib/tasks/format";
import { isOverdue } from "@/lib/tasks/period";
import { PRIORITY_LABELS, type Task } from "@/lib/tasks/types";

const PRIORITY_DOT = {
  high: "bg-danger",
  medium: "bg-warn",
  low: "bg-success",
} as const;

interface Props {
  task: Task;
  now: Date;
  onOpen(task: Task): void;
}

export function SortableTaskCard({ task, now, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={clsx(isDragging && "opacity-40")}
      {...attributes}
      {...listeners}
    >
      <TaskCard task={task} now={now} onOpen={onOpen} />
    </li>
  );
}

export function TaskCard({ task, now, onOpen, lifted }: Props & { lifted?: boolean }) {
  const overdue = isOverdue(task, now);
  const done = task.status === "done";

  return (
    <button
      type="button"
      onClick={() => onOpen(task)}
      className={clsx(
        "group w-full cursor-grab touch-manipulation rounded-xl border border-border bg-surface p-3 text-left shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition hover:border-accent/40 active:cursor-grabbing",
        lifted && "rotate-1 shadow-lg",
      )}
    >
      <div className="flex items-start gap-2">
        <span
          className={clsx("mt-1.5 size-2 shrink-0 rounded-full", PRIORITY_DOT[task.priority])}
          title={`Prioridade ${PRIORITY_LABELS[task.priority].toLowerCase()}`}
        />
        <span className={clsx("text-sm font-medium leading-snug", done && "text-muted line-through")}>
          {task.title}
        </span>
      </div>

      {(task.dueAt || task.description) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 pl-4 text-xs">
          {task.dueAt && (
            <span
              className={clsx(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5",
                overdue ? "bg-danger-soft font-medium text-danger" : "bg-surface-muted text-muted",
              )}
            >
              {done ? <CheckCircle2 className="size-3.5" /> : <CalendarClock className="size-3.5" />}
              {overdue && "Atrasada · "}
              {formatDueLabel(task.dueAt, now)}
            </span>
          )}
          {task.dueAt && task.remindMinutesBefore !== null && !done && (
            <Bell className="size-3.5 text-muted" aria-label="Com lembrete" />
          )}
          {task.description && (
            <span className="line-clamp-1 w-full text-muted">{task.description}</span>
          )}
        </div>
      )}
    </button>
  );
}
