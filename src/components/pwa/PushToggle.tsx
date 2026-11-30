"use client";

import { Bell, BellOff, Share } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { currentSubscription, pushSupport, subscribe, unsubscribe, type PushSupport } from "@/lib/push/client";

type Status = "loading" | "on" | "off" | "denied" | PushSupport;

async function detectStatus(): Promise<Status> {
  const support = pushSupport();
  if (support !== "supported") return support;
  if (Notification.permission === "denied") return "denied";
  try {
    return (await currentSubscription()) ? "on" : "off";
  } catch {
    return "off";
  }
}

export function PushToggle({ vapidPublicKey }: { vapidPublicKey: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [busy, setBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let active = true;
    detectStatus().then((s) => active && setStatus(s));
    return () => {
      active = false;
    };
  }, []);

  async function toggle() {
    setBusy(true);
    try {
      if (status === "on") {
        await unsubscribe();
        setStatus("off");
      } else {
        await subscribe(vapidPublicKey);
        setStatus("on");
        await fetch("/api/push/test", { method: "POST" });
      }
    } catch (error) {
      setStatus((error as Error).message === "permission-denied" ? "denied" : "off");
    } finally {
      setBusy(false);
    }
  }

  if (status === "loading" || status === "unsupported") return null;

  if (status === "needs-install") {
    return (
      <div className="relative">
        <Button variant="secondary" onClick={() => setShowHelp((v) => !v)}>
          <Bell className="size-4" /> <span className="hidden sm:inline">Notificações</span>
        </Button>
        {showHelp && (
          <div className="absolute right-0 top-12 z-20 w-72 rounded-2xl border border-border bg-surface p-4 text-sm shadow-lg">
            <p className="font-medium">Para receber lembretes no iPhone:</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
              <li>
                Toque em <Share className="inline size-4" /> Compartilhar no Safari.
              </li>
              <li>Escolha &quot;Adicionar à Tela de Início&quot;.</li>
              <li>Abra o app pelo ícone e ative aqui.</li>
            </ol>
          </div>
        )}
      </div>
    );
  }

  if (status === "denied") {
    return (
      <Button variant="secondary" disabled title="Permita notificações nos ajustes do navegador">
        <BellOff className="size-4" /> <span className="hidden sm:inline">Bloqueadas</span>
      </Button>
    );
  }

  return (
    <Button variant={status === "on" ? "secondary" : "primary"} onClick={toggle} disabled={busy}>
      {status === "on" ? <Bell className="size-4 text-accent" /> : <BellOff className="size-4" />}
      <span className="hidden sm:inline">{status === "on" ? "Notificações ativas" : "Ativar notificações"}</span>
    </Button>
  );
}
