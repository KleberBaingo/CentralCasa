"use client";

import { useState } from "react";
import Link from "next/link";
import { AuthCard, AuthField, authButtonCls } from "@/components/auth-card";
import { authClient } from "@/lib/auth-client";

export default function EsqueciSenhaPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const email = String(new FormData(e.currentTarget).get("email"));
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/redefinir-senha" });
    setLoading(false);
    if (error?.status === 429) return setError("Muitas tentativas seguidas. Espere um pouco e tente de novo.");
    if (error) return setError("Não foi possível enviar agora. Tente de novo em instantes.");
    // Mesmo se o e-mail não existir, mostramos a mesma mensagem (não revela quem tem conta).
    setSent(true);
  }

  return (
    <AuthCard subtitle="Esqueci minha senha">
      {sent ? (
        <div className="space-y-4 text-center text-sm">
          <p>
            Se esse e-mail tiver conta na Central, enviamos um link para criar uma senha nova. <b>Ele vale por 1 hora.</b>
          </p>
          <p className="text-ink-soft">Não chegou? Olhe a caixa de spam ou promoções.</p>
          <Link href="/login" className="inline-block font-semibold text-terracotta-deep hover:underline">
            Voltar para o login
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <p className="text-center text-sm text-ink-soft">Digite o e-mail da sua conta. Vamos mandar um link para você criar uma senha nova.</p>
          <AuthField name="email" label="E-mail" type="email" autoComplete="email" />
          {error && <p className="text-sm text-danger">{error}</p>}
          <button disabled={loading} className={authButtonCls}>
            {loading ? "Enviando…" : "Enviar link"}
          </button>
          <Link href="/login" className="block text-center text-sm text-ink-soft hover:underline">
            Lembrei a senha
          </Link>
        </form>
      )}
    </AuthCard>
  );
}
