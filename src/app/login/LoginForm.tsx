"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { sendCode, verifyCode, type LoginState } from "./actions";

const initial: LoginState = { step: "email", email: "" };

async function loginAction(state: LoginState, form: FormData): Promise<LoginState> {
  if (form.get("intent") === "restart") return initial;
  return state.step === "email" ? sendCode(state, form) : verifyCode(state, form);
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <form action={action} className="space-y-4">
      {state.step === "email" ? (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">E-mail</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={state.email}
            className="input"
            placeholder="voce@exemplo.com"
          />
        </label>
      ) : (
        <>
          <p className="text-sm text-muted">
            Enviei um código para <strong className="text-text">{state.email}</strong>.
          </p>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Código</span>
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              className="input tracking-[0.3em]"
            />
          </label>
        </>
      )}

      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Aguarde…" : state.step === "email" ? "Receber código" : "Entrar"}
      </Button>

      {state.step === "code" && (
        <button
          type="submit"
          name="intent"
          value="restart"
          formNoValidate
          className="w-full text-sm text-muted hover:text-text"
        >
          Usar outro e-mail
        </button>
      )}
    </form>
  );
}
