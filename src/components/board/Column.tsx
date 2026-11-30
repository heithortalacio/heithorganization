"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import clsx from "clsx";
import { Plus } from "lucide-react";
import { STATUS_LABELS, type Task, type TaskStatus } from "@/lib/tasks/types";
import { SortableTaskCard } from "./TaskCard";

const ACCENT: Record<TaskStatus, string> = {
  todo: "bg-muted",
  doing: "bg-accent",
  done: "bg-success",
};

interface Props {
  status: TaskStatus;
  tasks: Task[];
  now: Date;
  onOpen(task: Task): void;
  onAdd(status: TaskStatus): void;
}

export function Column({ status, tasks, now, onOpen, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${status}`, data: { status } });

  return (
    <section
      aria-label={STATUS_LABELS[status]}
      className={clsx(
        "flex max-h-full w-[85vw] shrink-0 snap-center flex-col rounded-2xl bg-surface-muted/70 sm:w-auto sm:min-w-0 sm:flex-1",
        isOver && "ring-2 ring-accent/40",
      )}
    >
      <header className="flex items-center justify-between px-3 pb-2 pt-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <span className={clsx("size-2 rounded-full", ACCENT[status])} />
          {STATUS_LABELS[status]}
          <span className="font-normal text-muted">{tasks.length}</span>
        </h2>
        <button
          type="button"
          onClick={() => onAdd(status)}
          className="rounded-lg p-1 text-muted hover:bg-surface hover:text-text"
          aria-label={`Nova tarefa em ${STATUS_LABELS[status]}`}
        >
          <Plus className="size-4" />
        </button>
      </header>

      <SortableContext id={status} items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-3">
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} now={now} onOpen={onOpen} />
          ))}
          {tasks.length === 0 && (
            <li className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-xs text-muted">
              Nada por aqui
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}
