import { describe, expect, it, vi } from "vitest";
import {
  reminderTime,
  sendDueReminders,
  type PushSubscriptionRecord,
  type ReminderDeps,
} from "../reminders";

describe("reminderTime", () => {
  it("subtracts the lead time from the due date", () => {
    expect(
      reminderTime({ dueAt: "2026-12-02T15:00:00.000Z", remindMinutesBefore: 60 }),
    ).toEqual(new Date("2026-12-02T14:00:00.000Z"));
  });

  it("is null without a due date or a reminder", () => {
    expect(reminderTime({ dueAt: null, remindMinutesBefore: 60 })).toBeNull();
    expect(reminderTime({ dueAt: "2026-12-02T15:00:00.000Z", remindMinutesBefore: null })).toBeNull();
  });
});

describe("sendDueReminders", () => {
  const now = new Date("2026-12-02T14:00:00.000Z");
  const phone: PushSubscriptionRecord = { id: "sub-phone", endpoint: "https://push/1", p256dh: "k", auth: "a" };
  const laptop: PushSubscriptionRecord = { id: "sub-laptop", endpoint: "https://push/2", p256dh: "k", auth: "a" };

  function deps(overrides: Partial<ReminderDeps> = {}): ReminderDeps {
    return {
      findDueReminders: vi.fn().mockResolvedValue([
        { taskId: "t1", userId: "u1", title: "Entrevista", dueAt: "2026-12-02T15:00:00.000Z" },
      ]),
      findSubscriptions: vi.fn().mockResolvedValue([phone, laptop]),
      sendPush: vi.fn().mockResolvedValue(201),
      deleteSubscription: vi.fn().mockResolvedValue(undefined),
      markReminded: vi.fn().mockResolvedValue(undefined),
      ...overrides,
    };
  }

  it("notifies every device and marks the task", async () => {
    const d = deps();
    const result = await sendDueReminders(d, now);

    expect(result).toEqual({ reminders: 1, sent: 2, expiredSubscriptions: 0 });
    expect(d.markReminded).toHaveBeenCalledWith("t1", now);
    const payload = JSON.parse(vi.mocked(d.sendPush).mock.calls[0][1]);
    expect(payload).toMatchObject({ title: "Entrevista", body: "Prazo: 02/12/2026, 12:00", url: "/?task=t1" });
  });

  it("removes subscriptions the push service reports as gone", async () => {
    const d = deps({
      sendPush: vi.fn(async (sub: PushSubscriptionRecord) => {
        if (sub.id === "sub-phone") throw Object.assign(new Error("gone"), { statusCode: 410 });
        return 201;
      }),
    });
    const result = await sendDueReminders(d, now);

    expect(result).toEqual({ reminders: 1, sent: 1, expiredSubscriptions: 1 });
    expect(d.deleteSubscription).toHaveBeenCalledWith("sub-phone");
  });

  it("keeps subscriptions on temporary failures and still marks the task", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const d = deps({ sendPush: vi.fn().mockRejectedValue(Object.assign(new Error("boom"), { statusCode: 500 })) });
    const result = await sendDueReminders(d, now);

    expect(result.sent).toBe(0);
    expect(d.deleteSubscription).not.toHaveBeenCalled();
    expect(d.markReminded).toHaveBeenCalledOnce();
  });
});
