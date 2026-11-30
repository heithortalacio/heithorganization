"use client";

import { Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { fromDateTimeInputs, toDateTimeInputs } from "@/lib/tasks/format";
import {
  PRIORITIES,
  PRIORITY_LABELS,
  REMINDER_OPTIONS,
  STATUS_LABELS,
  TASK_STATUSES,
  type Priority,
  type Task,
  type TaskDraft,
  type TaskStatus,
} from "@/lib/tasks/types";

export type DialogState =
  | { mode: "closed" }
  | { mode: "create"; status: TaskStatus }
  | { mode: "edit"; task: Task };

interface Props {
  state: DialogState;
  onClose(): void;
  onSave(draft: TaskDraft, id?: string): void;
  onDelete(id: string): void;
}

export function TaskDialog({ state, onClose, onSave, onDelete }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (state.mode === "closed") dialog.close();
    else if (!dialog.open) dialog.showModal();
  }, [state]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto w-full max-w-none rounded-t-3xl bg-surface p-0 text-text sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      {state.mode !== "closed" && (
        <TaskForm
          // Remount per task so the fields reset.
          key={state.mode === "edit" ? state.task.id : `new-${state.status}`}
          state={state}
          onClose={onClose}
          onSave={onSave}
          onDelete={onDelete}
        />
      )}
    </dialog>
  );
}

function TaskForm({
  state,
  onClose,
  onSave,
  onDelete,
}: Props & { state: Exclude<DialogState, { mode: "closed" }> }) {
  const task = state.mode === "edit" ? state.task : null;
  const initialDue = toDateTimeInputs(task?.dueAt ?? null);

  const [date, setDate] = useState(initialDue.date);
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");

  function submit(form: FormData) {
    const dueAt = fromDateTimeInputs(date, String(form.get("time") ?? ""));
    const reminder = String(form.get("reminder") ?? "");
    const description = String(form.get("description") ?? "").trim();

    onSave(
      {
        title: String(form.get("title") ?? "").trim(),
        description: description || null,
        priority,
        dueAt,
        remindMinutesBefore: dueAt && reminder !== "" ? Number(reminder) : null,
        status: (form.get("status") as TaskStatus | null) ?? (state.mode === "create" ? state.status : undefined),
      },
      task?.id,
    );
    onClose();
  }

  return (
    <form action={submit} className="space-y-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{task ? "Editar tarefa" : "Nova tarefa"}</h2>
        <button type="button" onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-surface-muted" aria-label="Fechar">
          <X className="size-5" />
        </button>
      </div>

      <input
        name="title"
        required
        maxLength={200}
        autoFocus={!task}
        defaultValue={task?.title}
        placeholder="O que precisa ser feito?"
        className="input text-base font-medium"
        aria-label="Título"
      />

      <textarea
        name="description"
        rows={3}
        maxLength={5000}
        defaultValue={task?.description ?? ""}
        placeholder="Detalhes (opcional)"
        className="input resize-none"
        aria-label="Descrição"
      />

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted">Data</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted">Hora</span>
          <input type="time" name="time" defaultValue={initialDue.time} disabled={!date} className="input disabled:opacity-50" />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted">Lembrete no celular</span>
        <select
          name="reminder"
          disabled={!date}
          defaultValue={task?.remindMinutesBefore ?? (task ? "" : 60)}
          className="input disabled:opacity-50"
        >
          {REMINDER_OPTIONS.map((o) => (
            <option key={o.label} value={o.minutes ?? ""}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="space-y-1.5">
        <legend className="text-xs font-medium text-muted">Prioridade</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-muted p-1">
          {PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriority(p)}
              aria-pressed={priority === p}
              className="rounded-lg py-1.5 text-sm text-muted aria-pressed:bg-surface aria-pressed:font-medium aria-pressed:text-text aria-pressed:shadow-sm"
            >
              {PRIORITY_LABELS[p]}
            </button>
          ))}
        </div>
      </fieldset>

      {task && (
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted">Coluna</span>
          <select name="status" defaultValue={task.status} className="input">
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="flex items-center gap-2 pt-1">
        {task && (
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
          >
            <Trash2 className="size-4" /> Excluir
          </Button>
        )}
        <Button type="button" variant="secondary" className="ml-auto" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit">Salvar</Button>
      </div>
    </form>
  );
}
