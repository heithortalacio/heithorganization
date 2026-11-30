"use client";

import { useCallback, useEffect, useState } from "react";
import { positionAt, tasksInColumn } from "@/lib/tasks/ordering";
import { statusPatch, type TaskRepository } from "@/lib/tasks/repository";
import type { Task, TaskDraft, TaskPatch, TaskStatus } from "@/lib/tasks/types";

/**
 * Board state with optimistic updates: the UI changes immediately and rolls
 * back if the repository call fails.
 */
export function useTasks(repository: TaskRepository) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    repository
      .list()
      .then((list) => active && setTasks(list))
      .catch(() => active && setError("Não consegui carregar as tarefas."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [repository]);

  const optimistic = useCallback(
    async (next: (current: Task[]) => Task[], commit: () => Promise<unknown>) => {
      let previous: Task[] = [];
      setTasks((current) => {
        previous = current;
        return next(current);
      });
      try {
        setError(null);
        await commit();
      } catch {
        setTasks(previous);
        setError("Não consegui salvar. Verifique a conexão e tente de novo.");
      }
    },
    [],
  );

  const create = useCallback(
    async (draft: TaskDraft) => {
      const status = draft.status ?? "todo";
      const column = tasksInColumn(tasks, status);
      const position = positionAt(column, column.length);
      try {
        setError(null);
        const created = await repository.create({ ...draft, status }, position);
        setTasks((current) => [...current, created]);
      } catch {
        setError("Não consegui criar a tarefa.");
      }
    },
    [repository, tasks],
  );

  const update = useCallback(
    (id: string, patch: TaskPatch) => {
      const current = tasks.find((t) => t.id === id);
      const full =
        patch.status && current && patch.status !== current.status
          ? { ...patch, ...statusPatch(patch.status, new Date()) }
          : patch;
      return optimistic(
        (list) => list.map((t) => (t.id === id ? { ...t, ...full } : t)),
        () => repository.update(id, full),
      );
    },
    [optimistic, repository, tasks],
  );

  /** Moves a task to `status`, at `index` among the other tasks of that column. */
  const move = useCallback(
    (id: string, status: TaskStatus, index: number) => {
      const others = tasksInColumn(tasks, status).filter((t) => t.id !== id);
      return update(id, { status, position: positionAt(others, index) });
    },
    [tasks, update],
  );

  const remove = useCallback(
    (id: string) =>
      optimistic(
        (list) => list.filter((t) => t.id !== id),
        () => repository.remove(id),
      ),
    [optimistic, repository],
  );

  return { tasks, loading, error, create, update, move, remove };
}
