import { NextResponse } from "next/server";
import { sendPush } from "@/lib/push/server";
import { createClient } from "@/lib/supabase/server";

/** Sends a test notification to every device of the signed-in user. */
export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { data: subscriptions } = await supabase
    .from("push_subscriptions")
    .select("id,endpoint,p256dh,auth");

  const payload = JSON.stringify({
    title: "Notificações ativadas",
    body: "É assim que os lembretes vão chegar.",
    url: "/",
  });
  const results = await Promise.allSettled((subscriptions ?? []).map((s) => sendPush(s, payload)));
  const sent = results.filter((r) => r.status === "fulfilled").length;
  return NextResponse.json({ sent });
}
