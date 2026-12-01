"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isEmailAllowed } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type LoginMode = "signin" | "signup";

export interface LoginState {
  mode: LoginMode;
  email: string;
  error?: string;
  notice?: string;
}

const credentialsSchema = z.object({
  email: z.email("Digite um e-mail válido."),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});

/**
 * E-mail and password sign-in. A magic link would not work for the installed
 * iPhone app: links open in Safari, which does not share cookies with it.
 */
export async function authenticate(state: LoginState, form: FormData): Promise<LoginState> {
  const mode: LoginMode = form.get("mode") === "signup" ? "signup" : "signin";
  const parsed = credentialsSchema.safeParse({
    email: String(form.get("email") ?? "").trim(),
    password: String(form.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { mode, email: String(form.get("email") ?? ""), error: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;
  if (!isEmailAllowed(email)) {
    return { mode, email, error: "Este app é pessoal e este e-mail não tem acesso." };
  }

  const supabase = await createClient();

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { mode, email, error: "Não consegui criar a conta. Tente de novo." };
    if (!data.session) {
      return {
        mode: "signin",
        email,
        notice: "Conta criada. Confirme pelo link que enviei para o seu e-mail e depois entre aqui.",
      };
    }
    redirect("/");
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const unconfirmed = error.code === "email_not_confirmed";
    return {
      mode,
      email,
      error: unconfirmed ? "Confirme seu e-mail pelo link que enviei antes de entrar." : "E-mail ou senha incorretos.",
    };
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
