"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthCard, AuthField, authButtonCls } from "@/components/auth-card";
import { authClient } from "@/lib/auth-client";

export function ResetForm({ token }: { token: string | null }) {
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(!token);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("confirm"))) return setError("As duas senhas não são iguais.");
    setLoading(true);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
    setLoading(false);
    if (error) {
      if (/token/i.test(error.code ?? error.message ?? "")) return setExpired(true);
      return setError(error.message ?? "Não foi possível salvar a senha.");
    }
    setDone(true);
  }

  if (expired) {
    return (
      <AuthCard subtitle="Link expirado">
        <p className="text-center text-sm">Este link expirou ou já foi usado. Peça um novo — ele vale por 1 hora.</p>
        <Link href="/esqueci-senha" className={`${authButtonCls} block text-center`}>
          Pedir novo link
        </Link>
      </AuthCard>
    );
  }

  if (done) {
    return (
      <AuthCard subtitle="Senha nova salva">
        <p className="text-center text-sm">Pronto! Sua senha foi trocada. Por segurança, saímos da sua conta nos outros aparelhos.</p>
        <Link href="/login" className={`${authButtonCls} block text-center`}>
          Entrar
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard subtitle="Criar senha nova">
      <form onSubmit={onSubmit} className="space-y-4">
        <AuthField name="password" label="Senha nova (mínimo 8 caracteres)" type="password" minLength={8} autoComplete="new-password" />
        <AuthField name="confirm" label="Repita a senha nova" type="password" minLength={8} autoComplete="new-password" />
        {error && <p className="text-sm text-danger">{error}</p>}
        <button disabled={loading} className={authButtonCls}>
          {loading ? "Salvando…" : "Salvar senha nova"}
        </button>
      </form>
    </AuthCard>
  );
}
