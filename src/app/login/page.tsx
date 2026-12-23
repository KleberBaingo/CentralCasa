"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const { error } =
      mode === "login"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: String(form.get("name")) });

    setLoading(false);
    if (error) {
      setError(
        error.status === 429
          ? "Muitas tentativas seguidas. Espere alguns segundos e tente de novo."
          : error.status === 401
            ? "E-mail ou senha incorretos."
            : (error.message ?? "Não foi possível entrar."),
      );
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={onSubmit} className="card w-full max-w-sm space-y-4 p-8">
        <div className="text-center">
          <p className="text-4xl">🌰</p>
          <h1 className="font-serif text-4xl">
            Central<span className="italic text-terracotta">casa</span>
          </h1>
          <p className="label mt-1">{mode === "login" ? "Entrar" : "Criar sua conta"}</p>
        </div>

        {mode === "signup" && <Field name="name" label="Nome" type="text" />}
        <Field name="email" label="E-mail" type="email" />
        <Field name="password" label="Senha" type="password" minLength={8} />

        {error && <p className="text-sm text-danger">{error}</p>}

        <button
          disabled={loading}
          className="w-full rounded-full bg-forest py-2.5 font-semibold text-paper transition hover:bg-forest-soft disabled:opacity-60"
        >
          {loading ? "Aguarde…" : mode === "login" ? "Entrar" : "Criar conta"}
        </button>

        {mode === "login" && (
          <Link href="/esqueci-senha" className="block text-center text-sm font-semibold text-terracotta-deep underline-offset-2 hover:underline">
            Esqueci minha senha
          </Link>
        )}

        <button
          type="button"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
          className="w-full text-center text-sm text-ink-soft underline-offset-2 hover:underline"
        >
          {mode === "login" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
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
