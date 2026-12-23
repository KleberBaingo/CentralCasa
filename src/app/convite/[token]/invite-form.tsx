"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { acceptInvite } from "@/features/household/actions";

export function InviteForm({ token, loggedInAs }: { token: string; loggedInAs: string | null }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function join() {
    await acceptInvite(token);
    router.push("/");
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const { error } = await authClient.signUp.email(
      { name: String(form.get("name")), email: String(form.get("email")), password: String(form.get("password")) },
      { headers: { "x-invite-token": token } },
    );
    if (error) {
      setLoading(false);
      setError(error.message ?? "Não foi possível criar a conta.");
      return;
    }
    try {
      await join();
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "Não foi possível entrar na casa.");
    }
  }

  if (loggedInAs) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-ink-soft">Você está logado como {loggedInAs}.</p>
        <button
          onClick={() => {
            setLoading(true);
            join().catch((err) => {
              setLoading(false);
              setError(err instanceof Error ? err.message : "Erro ao entrar.");
            });
          }}
          disabled={loading}
          className="w-full rounded-full bg-forest py-2.5 font-semibold text-paper disabled:opacity-60"
        >
          {loading ? "Entrando…" : "Entrar na casa"}
        </button>
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field name="name" label="Seu nome" type="text" />
      <Field name="email" label="E-mail" type="email" />
      <Field name="password" label="Crie uma senha" type="password" minLength={8} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <button disabled={loading} className="w-full rounded-full bg-forest py-2.5 font-semibold text-paper disabled:opacity-60">
        {loading ? "Criando…" : "Criar conta e entrar"}
      </button>
    </form>
  );
}

function Field(props: { name: string; label: string; type: string; minLength?: number }) {
  return (
    <label className="block">
      <span className="label">{props.label}</span>
      <input
        required
        name={props.name}
        type={props.type}
        minLength={props.minLength}
        className="mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 outline-none focus:border-terracotta"
      />
    </label>
  );
}
