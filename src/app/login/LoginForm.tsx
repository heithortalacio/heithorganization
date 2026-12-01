"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { authenticate, type LoginMode, type LoginState } from "./actions";

const initial: LoginState = { mode: "signin", email: "" };

export function LoginForm() {
  const [state, action, pending] = useActionState(authenticate, initial);
  const [mode, setMode] = useState<LoginMode>("signin");
  // The server can switch the mode, for example to "signin" after sign-up.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    setMode(state.mode);
  }
  const signup = mode === "signup";

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          key={state.email}
          className="input"
          placeholder="voce@exemplo.com"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Senha</span>
        <input
          name="password"
          type="password"
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={8}
          required
          className="input"
        />
      </label>

      {state.notice && <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm text-accent">{state.notice}</p>}
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Aguarde…" : signup ? "Criar conta" : "Entrar"}
      </Button>

      <button
        type="button"
        onClick={() => setMode(signup ? "signin" : "signup")}
        className="w-full text-sm text-muted hover:text-text"
      >
        {signup ? "Já tenho conta" : "Primeiro acesso? Criar conta"}
      </button>
    </form>
  );
}
