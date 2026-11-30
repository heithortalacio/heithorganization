import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Entrar · Heithorganization" };

export default function LoginPage() {
  if (!isSupabaseConfigured) redirect("/demo");

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="space-y-2 text-center">
          <Logo className="mx-auto size-12" />
          <h1 className="text-2xl font-semibold tracking-tight">Heithorganization</h1>
          <p className="text-sm text-muted">Seu quadro de tarefas, em qualquer lugar.</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <LoginForm />
        </div>
        <p className="text-center text-sm text-muted">
          Só quer ver como funciona?{" "}
          <Link href="/demo" className="font-medium text-accent hover:underline">
            Abrir a demonstração
          </Link>
        </p>
      </div>
    </main>
  );
}
