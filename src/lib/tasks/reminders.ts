import type { Task } from "./types";

/** When the reminder for a task should fire, or null if it has none. */
export function reminderTime(
  task: Pick<Task, "dueAt" | "remindMinutesBefore">,
): Date | null {
  if (!task.dueAt || task.remindMinutesBefore === null) return null;
  return new Date(new Date(task.dueAt).getTime() - task.remindMinutesBefore * 60_000);
}

export interface DueReminder {
  taskId: string;
  userId: string;
  title: string;
  dueAt: string;
}

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface ReminderDeps {
  findDueReminders(now: Date): Promise<DueReminder[]>;
  findSubscriptions(userId: string): Promise<PushSubscriptionRecord[]>;
  /** Sends one push. Resolves with the HTTP status code from the push service. */
  sendPush(subscription: PushSubscriptionRecord, payload: string): Promise<number>;
  deleteSubscription(id: string): Promise<void>;
  markReminded(taskId: string, at: Date): Promise<void>;
}

export interface ReminderRunResult {
  reminders: number;
  sent: number;
  expiredSubscriptions: number;
}

/** Push services answer 404 or 410 when a subscription no longer exists. */
const GONE = new Set([404, 410]);

export function formatDue(dueAt: string, timeZone: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone,
  }).format(new Date(dueAt));
}

/**
 * Sends every reminder whose time has come, cleans up subscriptions that the
 * push service reports as gone, and marks each task so it is never sent twice.
 */
export async function sendDueReminders(
  deps: ReminderDeps,
  now: Date,
  timeZone = "America/Sao_Paulo",
): Promise<ReminderRunResult> {
  const result: ReminderRunResult = { reminders: 0, sent: 0, expiredSubscriptions: 0 };
  const due = await deps.findDueReminders(now);

  for (const reminder of due) {
    result.reminders++;
    const subscriptions = await deps.findSubscriptions(reminder.userId);
    const payload = JSON.stringify({
      title: reminder.title,
      body: `Prazo: ${formatDue(reminder.dueAt, timeZone)}`,
      url: `/?task=${reminder.taskId}`,
      tag: reminder.taskId,
    });

    for (const subscription of subscriptions) {
      try {
        const status = await deps.sendPush(subscription, payload);
        if (status >= 200 && status < 300) result.sent++;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status !== undefined && GONE.has(status)) {
          await deps.deleteSubscription(subscription.id);
          result.expiredSubscriptions++;
        } else {
          console.error("push failed", { taskId: reminder.taskId, status });
        }
      }
    }

    await deps.markReminded(reminder.taskId, now);
  }

  return result;
}
