import { addDays, addHours, setHours, startOfHour } from "date-fns";
import type { TaskRepository } from "./repository";
import type { Task, TaskDraft, TaskPatch } from "./types";

const STORAGE_KEY = "heithorganization:demo-tasks";

/** Browser-only repository used by the public demo. Nothing leaves the device. */
export class LocalTaskRepository implements TaskRepository {
  constructor(private readonly injected?: Storage) {}

  /** Resolved lazily so the class can be created during server rendering. */
  private get storage(): Storage {
    return this.injected ?? window.localStorage;
  }

  async list(): Promise<Task[]> {
    const raw = this.storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seeded = seedTasks(new Date());
      this.save(seeded);
      return seeded;
    }
    try {
      return JSON.parse(raw) as Task[];
    } catch {
      return [];
    }
  }

  async create(draft: TaskDraft, position: number): Promise<Task> {
    const task: Task = {
      id: crypto.randomUUID(),
      status: "todo",
      ...draft,
      position,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    this.save([...(await this.list()), task]);
    return task;
  }

  async update(id: string, patch: TaskPatch): Promise<Task> {
    const tasks = await this.list();
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) throw new Error(`Task ${id} not found`);
    tasks[index] = { ...tasks[index], ...patch };
    this.save(tasks);
    return tasks[index];
  }

  async remove(id: string): Promise<void> {
    this.save((await this.list()).filter((t) => t.id !== id));
  }

  private save(tasks: Task[]) {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }
}

/** A few example tasks so the demo board is not empty on first visit. */
export function seedTasks(now: Date): Task[] {
  const at = (days: number, hour: number) =>
    startOfHour(setHours(addDays(now, days), hour)).toISOString();
  const base = { description: null, completedAt: null, createdAt: now.toISOString() };

  return [
    { ...base, id: "demo-1", title: "Revisar currículo", status: "doing", priority: "high", dueAt: at(0, 18), remindMinutesBefore: 60, position: 1000 },
    { ...base, id: "demo-2", title: "Estudar TypeScript (2h)", status: "todo", priority: "medium", dueAt: at(1, 20), remindMinutesBefore: 15, position: 1000 },
    { ...base, id: "demo-3", title: "Aplicar para 3 vagas", status: "todo", priority: "high", dueAt: at(3, 12), remindMinutesBefore: 60 * 24, position: 2000 },
    { ...base, id: "demo-4", title: "Planejar o mês", status: "todo", priority: "low", dueAt: at(20, 9), remindMinutesBefore: null, position: 3000 },
    { ...base, id: "demo-5", title: "Ideias de projetos", status: "todo", priority: "low", dueAt: null, remindMinutesBefore: null, position: 4000 },
    { ...base, id: "demo-6", title: "Configurar o quadro", status: "done", priority: "medium", dueAt: addHours(now, -3).toISOString(), remindMinutesBefore: null, position: 1000, completedAt: addHours(now, -4).toISOString() },
  ];
}
