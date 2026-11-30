"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isEmailAllowed } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  step: "email" | "code";
  email: string;
  error?: string;
}

const emailSchema = z.email("Digite um e-mail válido.");
const codeSchema = z.string().regex(/^\d{6,10}$/, "O código tem só números.");

/**
 * Sign-in uses a one-time code instead of a magic link: on iPhone the
 * installed app and Safari do not share cookies, so a link would sign in the
 * wrong one.
 */
export async function sendCode(_: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(String(form.get("email") ?? "").trim());
  if (!parsed.success) return { step: "email", email: "", error: parsed.error.issues[0].message };

  const email = parsed.data;
  if (!isEmailAllowed(email)) {
    return { step: "email", email, error: "Este app é pessoal e este e-mail não tem acesso." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email });
  if (error) return { step: "email", email, error: "Não consegui enviar o código. Tente de novo." };

  return { step: "code", email };
}

export async function verifyCode(state: LoginState, form: FormData): Promise<LoginState> {
  const parsed = codeSchema.safeParse(String(form.get("code") ?? "").trim());
  if (!parsed.success) return { ...state, error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: state.email,
    token: parsed.data,
    type: "email",
  });
  if (error) return { ...state, error: "Código inválido ou expirado." };

  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
