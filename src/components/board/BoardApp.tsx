"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { signOut } from "@/app/login/actions";
import { PushToggle } from "@/components/pwa/PushToggle";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";
import { LocalTaskRepository } from "@/lib/tasks/local-repository";
import { positionAt, tasksInColumn } from "@/lib/tasks/ordering";
import { filterByPeriod, type Period } from "@/lib/tasks/period";
import type { TaskRepository } from "@/lib/tasks/repository";
import { SupabaseTaskRepository } from "@/lib/tasks/supabase-repository";
import { TASK_STATUSES, type Task, type TaskStatus } from "@/lib/tasks/types";
import { Column } from "./Column";
import { PeriodPicker } from "./PeriodPicker";
import { TaskCard } from "./TaskCard";
import { TaskDialog, type DialogState } from "./TaskDialog";
import { useNow } from "./useNow";
import { useTasks } from "./useTasks";

type Props =
  | { mode: "demo" }
  | { mode: "cloud"; email: string; vapidPublicKey: string | null };

export function BoardApp(props: Props) {
  const repository = useMemo<TaskRepository>(
    () => (props.mode === "demo" ? new LocalTaskRepository() : new SupabaseTaskRepository(createClient())),
    [props.mode],
  );
  const { tasks, loading, error, create, update, move, remove } = useTasks(repository);
  const now = useNow();
  const [period, setPeriod] = useState<Period>({ kind: "week" });
  const [dialog, setDialog] = useState<DialogState>({ mode: "closed" });
  const [dragging, setDragging] = useState<Task | null>(null);

  // A tapped notification opens the board at /?task=<id>: open that task once.
  const taskParam = useSearchParams().get("task");
  const [openedParam, setOpenedParam] = useState<string | null>(null);
  if (taskParam && taskParam !== openedParam) {
    const task = tasks.find((t) => t.id === taskParam);
    if (task) {
      setOpenedParam(taskParam);
      setDialog({ mode: "edit", task });
    }
  }

  const visible = useMemo(() => filterByPeriod(tasks, period, now), [tasks, period, now]);
  const hiddenUndated = period.kind === "all" ? 0 : tasks.filter((t) => !t.dueAt && t.status !== "done").length;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Long-press on touch screens, so the board still scrolls normally.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragStart(event: DragStartEvent) {
    setDragging(tasks.find((t) => t.id === event.active.id) ?? null);
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setDragging(null);
    if (!over) return;
    const status = over.data.current?.status as TaskStatus | undefined;
    if (!status) return;

    const column = tasksInColumn(visible, status).filter((t) => t.id !== active.id);
    const overIndex = column.findIndex((t) => t.id === over.id);
    move(String(active.id), status, overIndex === -1 ? column.length : overIndex);
  }

  return (
    <div className="flex h-dvh flex-col pt-[env(safe-area-inset-top)]">
      {props.mode === "demo" && (
        <div className="bg-accent-soft px-4 py-2 text-center text-xs text-accent">
          Demonstração: as tarefas ficam salvas só neste navegador.{" "}
          <Link href="/login" className="font-medium underline">
            Entrar
          </Link>
        </div>
      )}

      <header className="flex items-center gap-3 px-4 pt-4 sm:px-6">
        <Logo className="size-8 shrink-0" />
        <h1 className="text-lg font-semibold tracking-tight">Heithorganization</h1>
        <div className="ml-auto flex items-center gap-2">
          {props.mode === "cloud" && props.vapidPublicKey && <PushToggle vapidPublicKey={props.vapidPublicKey} />}
          <Button onClick={() => setDialog({ mode: "create", status: "todo" })}>
            <Plus className="size-4" /> <span className="hidden sm:inline">Nova tarefa</span>
          </Button>
          {props.mode === "cloud" && (
            <form action={signOut}>
              <Button variant="ghost" type="submit" aria-label="Sair" title={`Sair (${props.email})`}>
                <LogOut className="size-4" />
              </Button>
            </form>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6">
        <PeriodPicker value={period} now={now} onChange={setPeriod} />
        {hiddenUndated > 0 && (
          <button type="button" onClick={() => setPeriod({ kind: "all" })} className="text-sm text-muted hover:text-text">
            + {hiddenUndated} sem data
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mx-4 mb-3 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger sm:mx-6">
          {error}
        </p>
      )}

      <main className="min-h-0 flex-1 pb-[env(safe-area-inset-bottom)]">
        {loading ? (
          <p className="px-6 text-sm text-muted">Carregando…</p>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
            <div className="flex h-full snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 sm:gap-4 sm:px-6">
              {TASK_STATUSES.map((status) => (
                <Column
                  key={status}
                  status={status}
                  tasks={tasksInColumn(visible, status)}
                  now={now}
                  onOpen={(task) => setDialog({ mode: "edit", task })}
                  onAdd={(s) => setDialog({ mode: "create", status: s })}
                />
              ))}
            </div>
            <DragOverlay>{dragging && <TaskCard task={dragging} now={now} onOpen={() => {}} lifted />}</DragOverlay>
          </DndContext>
        )}
      </main>

      <TaskDialog
        state={dialog}
        onClose={() => setDialog({ mode: "closed" })}
        onDelete={remove}
        onSave={(draft, id) => {
          if (!id) return void create(draft);
          const current = tasks.find((t) => t.id === id);
          const { status, ...fields } = draft;
          if (!status || status === current?.status) return void update(id, fields);
          // A task moved through the form goes to the end of its new column.
          const target = tasksInColumn(tasks, status);
          void update(id, { ...fields, status, position: positionAt(target, target.length) });
        }}
      />
    </div>
  );
}
