import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { requireEnv } from "@/lib/env";
import type { PushSubscriptionRecord } from "@/lib/tasks/reminders";

let configured = false;

export async function sendPush(subscription: PushSubscriptionRecord, payload: string): Promise<number> {
  if (!configured) {
    setVapidDetails(
      requireEnv("VAPID_SUBJECT"),
      requireEnv("NEXT_PUBLIC_VAPID_PUBLIC_KEY"),
      requireEnv("VAPID_PRIVATE_KEY"),
    );
    configured = true;
  }
  const result = await sendNotification(
    { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
    payload,
    { TTL: 60 * 60, urgency: "high" },
  );
  return result.statusCode;
}
