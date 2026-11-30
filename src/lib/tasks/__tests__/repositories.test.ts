import { describe, expect, it } from "vitest";
import { LocalTaskRepository, seedTasks } from "../local-repository";
import { statusPatch } from "../repository";
import { fromRow, toRow, type TaskRow } from "../supabase-repository";

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { return this.data.get(key) ?? null; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

describe("LocalTaskRepository", () => {
  it("seeds the demo board on first use", async () => {
    const repo = new LocalTaskRepository(new MemoryStorage());
    expect((await repo.list()).length).toBe(seedTasks(new Date()).length);
  });

  it("creates, updates and removes tasks", async () => {
    const repo = new LocalTaskRepository(new MemoryStorage());
    const task = await repo.create(
      { title: "Nova", description: null, priority: "high", dueAt: null, remindMinutesBefore: null },
      500,
    );
    expect(task).toMatchObject({ title: "Nova", status: "todo", position: 500 });

    const moved = await repo.update(task.id, statusPatch("done", new Date("2026-12-02T00:00:00Z")));
    expect(moved.completedAt).toBe("2026-12-02T00:00:00.000Z");

    await repo.remove(task.id);
    expect((await repo.list()).some((t) => t.id === task.id)).toBe(false);
  });
});

describe("Supabase row mapping", () => {
  const row: TaskRow = {
    id: "1",
    title: "Estudar",
    description: "cap. 3",
    status: "doing",
    priority: "low",
    due_at: "2026-12-02T15:00:00.000Z",
    remind_minutes_before: 15,
    position: 1000,
    created_at: "2026-11-30T00:00:00.000Z",
    completed_at: null,
  };

  it("round-trips a row through the domain model", () => {
    const task = fromRow(row);
    expect(task.dueAt).toBe(row.due_at);
    const writable: Partial<TaskRow> = { ...row };
    delete writable.id;
    delete writable.created_at;
    expect(toRow(task)).toEqual(writable);
  });

  it("only sends the fields that changed", () => {
    expect(toRow({ status: "done" })).toEqual({ status: "done" });
  });

  it("clears the completion date when a task leaves 'done'", () => {
    expect(statusPatch("todo", new Date())).toEqual({ status: "todo", completedAt: null });
  });
});
