import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendPush } from "@/lib/push/server";
import { createServiceClient } from "@/lib/supabase/server";
import { sendDueReminders, type DueReminder } from "@/lib/tasks/reminders";

export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Called every minute by pg_cron in Supabase (see supabase/cron.sql).
 * Sends push reminders that are due and marks them as sent.
 */
async function handler(request: Request) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = createServiceClient();

  const result = await sendDueReminders(
    {
      async findDueReminders(now) {
        const { data, error } = await db
          .from("tasks")
          .select("id,user_id,title,due_at")
          .lte("remind_at", now.toISOString())
          .is("reminded_at", null)
          .neq("status", "done")
          .limit(100);
        if (error) throw error;
        return (data ?? []).map(
          (row): DueReminder => ({ taskId: row.id, userId: row.user_id, title: row.title, dueAt: row.due_at }),
        );
      },
      async findSubscriptions(userId) {
        const { data, error } = await db
          .from("push_subscriptions")
          .select("id,endpoint,p256dh,auth")
          .eq("user_id", userId);
        if (error) throw error;
        return data ?? [];
      },
      sendPush,
      async deleteSubscription(id) {
        await db.from("push_subscriptions").delete().eq("id", id);
      },
      async markReminded(taskId, at) {
        await db.from("tasks").update({ reminded_at: at.toISOString() }).eq("id", taskId);
      },
    },
    new Date(),
    process.env.APP_TIME_ZONE,
  );

  return NextResponse.json(result);
}

export { handler as GET, handler as POST };
