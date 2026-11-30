import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BoardApp } from "@/components/board/BoardApp";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!isSupabaseConfigured) redirect("/demo");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <Suspense>
      <BoardApp
        mode="cloud"
        email={user.email ?? ""}
        vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
      />
    </Suspense>
  );
}
