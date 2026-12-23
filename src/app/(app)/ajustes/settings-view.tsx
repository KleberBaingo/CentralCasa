"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, CircleHelp, Copy, Download, LogOut, MessageCircle, UserPlus, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { createInvite, removeMember, revokeInvite } from "@/features/household/actions";
import type { Member } from "@/features/household/queries";

export function SettingsView({
  members,
  invites,
  isOwner,
  meId,
}: {
  members: Member[];
  invites: { id: string; token: string; expiresAt: string }[];
  isOwner: boolean;
  meId: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState<string | null>(null);
  const link = (token: string) => `${typeof window !== "undefined" ? window.location.origin : ""}/convite/${token}`;

  async function copy(token: string) {
    await navigator.clipboard.writeText(link(token));
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  }

  return (
    <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
      <section className="card p-5">
        <h2 className="mb-1 font-serif text-2xl">Quem usa a casa</h2>
        <p className="mb-4 text-sm text-ink-soft">Todos os membros veem e editam tudo.</p>
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-xl bg-paper p-3">
              <span className="grid size-9 place-items-center rounded-full text-sm font-semibold text-paper" style={{ background: m.color }}>
                {m.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {m.name} {m.id === meId && <span className="font-normal text-ink-soft">(você)</span>}
                </span>
                <span className="block truncate text-xs text-ink-soft">
                  {m.email} · {m.isOwner ? "criou a casa" : "membro"}
                </span>
              </span>
              {isOwner && !m.isOwner && (
                <button
                  onClick={() => confirm(`Tirar o acesso de ${m.name}?`) && start(() => removeMember(m.id))}
                  className="rounded-full p-2 text-ink-soft hover:bg-card hover:text-danger"
                  aria-label={`Remover ${m.name}`}
                >
                  <X className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>

        {isOwner && (
          <div className="mt-5 border-t border-line pt-4">
            <button
              disabled={pending}
              onClick={() => start(async () => void (await createInvite()))}
              className="flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-paper disabled:opacity-60"
            >
              <UserPlus className="size-4" /> Gerar link de convite
            </button>
            <p className="mt-2 text-xs text-ink-soft">Mande o link para quem vai usar com você. Vale por 7 dias e só uma vez.</p>
            {invites.length > 0 && (
              <ul className="mt-3 space-y-2">
                {invites.map((i) => (
                  <li key={i.id} className="rounded-xl border border-dashed border-terracotta/50 p-3">
                    <p className="truncate font-mono text-[11px] text-ink-soft">{link(i.token)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button onClick={() => copy(i.token)} className="flex items-center gap-1 rounded-full border border-line px-3 py-1 text-xs hover:bg-card">
                        {copied === i.token ? <Check className="size-3" /> : <Copy className="size-3" />}
                        {copied === i.token ? "Copiado" : "Copiar link"}
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(`Te convidei para a nossa central da casa 🌰 ${link(i.token)}`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 rounded-full border border-line px-3 py-1 text-xs hover:bg-card"
                      >
                        <MessageCircle className="size-3" /> WhatsApp
                      </a>
                      <button onClick={() => start(() => revokeInvite(i.id))} className="ml-auto text-xs text-ink-soft hover:text-danger">
                        Cancelar convite
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <ChangePassword />

      <section className="card h-fit p-5">
        <h2 className="mb-1 font-serif text-2xl">Seus dados</h2>
        <p className="mb-4 text-sm text-ink-soft">Baixe uma cópia de tudo (tarefas, agenda, hábitos, conteúdo e campanhas) em um arquivo.</p>
        <a href="/api/exportar" className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-sm hover:border-terracotta">
          <Download className="size-4" /> Exportar dados (JSON)
        </a>
        <div className="mt-6 border-t border-line pt-4">
          <Link href="/ajuda" className="mb-4 flex items-center gap-2 text-sm font-semibold text-terracotta-deep hover:underline">
            <CircleHelp className="size-4" /> Como usar a Central (guia)
          </Link>
          <button
            onClick={async () => {
              await authClient.signOut();
              router.push("/login");
              router.refresh();
            }}
            className="flex items-center gap-2 text-sm text-ink-soft hover:text-danger"
          >
            <LogOut className="size-4" /> Sair desta conta
          </button>
        </div>
      </section>
    </div>
  );
}

function ChangePassword() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(null);
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const newPassword = String(form.get("new"));
    if (newPassword !== String(form.get("confirm"))) return setMsg({ ok: false, text: "As duas senhas novas não são iguais." });
    setLoading(true);
    const { error } = await authClient.changePassword({
      currentPassword: String(form.get("current")),
      newPassword,
      revokeOtherSessions: true,
    });
    setLoading(false);
    if (error) {
      return setMsg({
        ok: false,
        text: error.status === 400 || error.status === 401 ? "Senha atual incorreta." : (error.message ?? "Não foi possível trocar a senha."),
      });
    }
    formEl.reset();
    setMsg({ ok: true, text: "Senha trocada! Saímos da sua conta nos outros aparelhos." });
  }

  const input = "mt-1 w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-terracotta";
  return (
    <section className="card h-fit p-5">
      <h2 className="mb-1 font-serif text-2xl">Sua senha</h2>
      <p className="mb-4 text-sm text-ink-soft">Troque quando quiser. Esqueceu? Saia da conta e use “Esqueci minha senha”.</p>
      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block">
          <span className="label">Senha atual</span>
          <input name="current" type="password" required autoComplete="current-password" className={input} />
        </label>
        <label className="block">
          <span className="label">Senha nova (mínimo 8)</span>
          <input name="new" type="password" required minLength={8} autoComplete="new-password" className={input} />
        </label>
        <label className="block">
          <span className="label">Repita a senha nova</span>
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={input} />
        </label>
        {msg && <p className={msg.ok ? "text-sm text-forest" : "text-sm text-danger"}>{msg.text}</p>}
        <button disabled={loading} className="rounded-full bg-forest px-4 py-2 text-sm font-semibold text-paper disabled:opacity-60">
          {loading ? "Salvando…" : "Trocar senha"}
        </button>
      </form>
    </section>
  );
}
