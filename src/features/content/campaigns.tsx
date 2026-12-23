"use client";

import { useEffect, useState, useTransition } from "react";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { BadgeDollarSign, Check, Plus, Trash2, X } from "lucide-react";
import { addDeliverable, createCampaign, deleteCampaign, setCampaignPaid, updateCampaign } from "./actions";
import { ApprovalChip, PlatformChip, dueInfo } from "./content-card";
import {
  CAMPAIGN_COLORS,
  CAMPAIGN_STATUSES,
  PLATFORMS,
  brl,
  platformMeta,
  stageMeta,
  type CampaignDTO,
  type CampaignKind,
  type CampaignStatus,
  type ContentDTO,
  type Platform,
} from "./types";

const d = (iso: string) => format(parseISO(iso), "d 'de' MMM", { locale: ptBR });

function paymentInfo(c: CampaignDTO, today: string) {
  if (!c.feeCents) return null;
  if (c.paid) return { label: "Pago", tone: "ok" as const };
  if (c.paymentDue && c.paymentDue < today) return { label: `Atrasado desde ${d(c.paymentDue)}`, tone: "late" as const };
  return { label: c.paymentDue ? `Receber ${d(c.paymentDue)}` : "A receber", tone: "wait" as const };
}

/* ───────────── Quadro de campanhas ───────────── */

export function CampaignsBoard({
  campaigns,
  items,
  today,
  onOpenCampaign,
  onCreate,
}: {
  campaigns: CampaignDTO[];
  items: ContentDTO[];
  today: string;
  onOpenCampaign: (c: CampaignDTO) => void;
  onCreate: () => void;
}) {
  const [showClosed, setShowClosed] = useState(false);
  const visible = campaigns.filter((c) => showClosed || c.status !== "encerrada");
  const unpaid = campaigns.filter((c) => c.feeCents && !c.paid);
  const toReceive = unpaid.reduce((s, c) => s + (c.feeCents ?? 0), 0);
  const late = unpaid.filter((c) => c.paymentDue && c.paymentDue < today);
  const received = campaigns.filter((c) => c.paid).reduce((s, c) => s + (c.feeCents ?? 0), 0);
  const pendingDeliverables = items.filter((i) => i.campaignId && i.stage !== "published").length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="A receber" value={brl(toReceive)} />
        <Stat label="Pagamentos atrasados" value={String(late.length)} tone={late.length ? "late" : undefined} sub={late.length ? brl(late.reduce((s, c) => s + (c.feeCents ?? 0), 0)) : undefined} />
        <Stat label="Recebido" value={brl(received)} />
        <Stat label="Entregas pendentes" value={String(pendingDeliverables)} />
      </div>

      {campaigns.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-serif text-2xl">Nenhuma campanha ainda</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
            Uma campanha junta os posts combinados com uma marca: o que entregar, até quando, quanto vai receber e o que a marca já aprovou.
          </p>
          <button onClick={onCreate} className="mt-4 rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper">
            + Criar primeira campanha
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((c) => {
              const delivs = items.filter((i) => i.campaignId === c.id);
              const published = delivs.filter((i) => i.stage === "published").length;
              const withBrand = delivs.filter((i) => i.approval === "enviado").length;
              const changes = delivs.filter((i) => i.approval === "ajustes").length;
              const pay = paymentInfo(c, today);
              const lateDue = c.dueDate && c.dueDate < today && c.status !== "entregue" && c.status !== "encerrada";
              return (
                <button key={c.id} onClick={() => onOpenCampaign(c)} className="card flex flex-col justify-start overflow-hidden text-left transition hover:border-terracotta/50">
                  <div className="h-1.5" style={{ background: c.color }} />
                  <div className="p-4">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="rounded-md px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-paper" style={{ background: c.color }}>
                        {c.kind}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-ink-soft">{CAMPAIGN_STATUSES.find((s) => s.id === c.status)?.label}</span>
                    </div>
                    <p className="font-serif text-2xl leading-tight">{c.brand || c.name}</p>
                    {c.brand && c.brand !== c.name && <p className="text-sm text-ink-soft">{c.name}</p>}

                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[11px] text-ink-soft">
                        <span>
                          {published} de {delivs.length} publicados
                        </span>
                        {c.dueDate && <span className={clsx(lateDue && "font-semibold text-danger")}>prazo {d(c.dueDate)}</span>}
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-card-strong">
                        <div className="h-full rounded-full" style={{ width: `${delivs.length ? (published / delivs.length) * 100 : 0}%`, background: c.color }} />
                      </div>
                    </div>

                    {(withBrand > 0 || changes > 0) && (
                      <p className="mt-2 text-[11px] text-ink-soft">
                        {withBrand > 0 && `${withBrand} com a marca`}
                        {withBrand > 0 && changes > 0 && " · "}
                        {changes > 0 && <span className="font-semibold text-danger">{changes} com ajustes</span>}
                      </p>
                    )}

                    {pay && (
                      <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-sm">
                        <span className="font-semibold">{brl(c.feeCents!)}</span>
                        <span
                          className={clsx(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            pay.tone === "ok" && "bg-forest/15 text-forest",
                            pay.tone === "wait" && "bg-terracotta/15 text-terracotta-deep",
                            pay.tone === "late" && "bg-danger/15 text-danger",
                          )}
                        >
                          {pay.label}
                        </span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {campaigns.some((c) => c.status === "encerrada") && (
            <button onClick={() => setShowClosed((s) => !s)} className="text-xs text-ink-soft hover:underline">
              {showClosed ? "Esconder encerradas" : "Mostrar campanhas encerradas"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "late" }) {
  return (
    <div className="card p-4">
      <p className="label">{label}</p>
      <p className={clsx("mt-1 font-serif text-3xl", tone === "late" && "text-danger")}>{value}</p>
      {sub && <p className="text-xs text-danger">{sub}</p>}
    </div>
  );
}

/* ───────────── Janela da campanha ───────────── */

export type CampaignDialogState = { mode: "create" } | { mode: "edit"; campaign: CampaignDTO } | null;

export function CampaignDialog({
  state,
  items,
  today,
  onClose,
  onOpenItem,
}: {
  state: CampaignDialogState;
  items: ContentDTO[];
  today: string;
  onClose: () => void;
  onOpenItem: (i: ContentDTO) => void;
}) {
  if (!state) return null;
  return (
    <CampaignForm
      key={state.mode === "edit" ? state.campaign.id : "new"}
      campaign={state.mode === "edit" ? state.campaign : null}
      items={items}
      today={today}
      onClose={onClose}
      onOpenItem={onOpenItem}
    />
  );
}

function CampaignForm({
  campaign,
  items,
  today,
  onClose,
  onOpenItem,
}: {
  campaign: CampaignDTO | null;
  items: ContentDTO[];
  today: string;
  onClose: () => void;
  onOpenItem: (i: ContentDTO) => void;
}) {
  const [brand, setBrand] = useState(campaign?.brand ?? "");
  const [name, setName] = useState(campaign?.name ?? "");
  const [kind, setKind] = useState<CampaignKind>(campaign?.kind ?? "publi");
  const [status, setStatus] = useState<CampaignStatus>(campaign?.status ?? "ativa");
  const [color, setColor] = useState(campaign?.color ?? CAMPAIGN_COLORS[0]);
  const [dueDate, setDueDate] = useState(campaign?.dueDate ?? "");
  const [fee, setFee] = useState(campaign?.feeCents ? String(campaign.feeCents / 100).replace(".", ",") : "");
  const [paymentDue, setPaymentDue] = useState(campaign?.paymentDue ?? "");
  const [contact, setContact] = useState(campaign?.contact ?? "");
  const [notes, setNotes] = useState(campaign?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const delivs = campaign ? items.filter((i) => i.campaignId === campaign.id) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const feeNum = fee.trim() ? Number(fee.replace(/\./g, "").replace(",", ".")) : null;
    if (feeNum !== null && Number.isNaN(feeNum)) return setError("Valor do cachê inválido");
    const data = {
      name: name.trim() || brand.trim(),
      brand: brand || null,
      kind,
      status,
      color,
      dueDate: dueDate || null,
      fee: feeNum,
      paymentDue: paymentDue || null,
      contact,
      notes,
    };
    start(async () => {
      try {
        if (campaign) await updateCampaign(campaign.id, data);
        else await createCampaign(data);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Não foi possível salvar");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-end bg-ink/25 backdrop-blur-[2px] md:items-stretch" onMouseDown={onClose}>
      <form
        onSubmit={save}
        onMouseDown={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-3xl bg-paper p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl md:h-full md:max-h-none md:max-w-lg md:rounded-none md:border-l md:border-line"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="label">{campaign ? "Campanha" : "Nova campanha"}</p>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-card" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>

        <div className="mb-4 flex gap-1 rounded-xl border border-line bg-card p-1">
          {(["publi", "projeto"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={clsx("flex-1 rounded-lg py-1.5 text-xs font-semibold", kind === k ? "bg-forest text-paper" : "hover:bg-card-strong")}
            >
              {k === "publi" ? "Publi (marca paga)" : "Projeto próprio"}
            </button>
          ))}
        </div>

        {kind === "publi" && (
          <input
            autoFocus={!campaign}
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Nome da marca"
            className="mb-2 w-full bg-transparent font-serif text-3xl outline-none placeholder:text-ink-soft/50"
          />
        )}
        <input
          autoFocus={!campaign && kind === "projeto"}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={kind === "publi" ? "Nome da campanha (ex.: Natal 2026)" : "Nome do projeto (ex.: Série de férias)"}
          className={clsx("mb-4 w-full bg-transparent outline-none placeholder:text-ink-soft/50", kind === "publi" ? "text-base" : "font-serif text-3xl")}
        />

        <div className="grid grid-cols-2 gap-3">
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value as CampaignStatus)} className={inputCls}>
              {CAMPAIGN_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Prazo final">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputCls} />
          </Field>
        </div>

        {kind === "publi" && (
          <div className="mb-4 rounded-2xl border border-line bg-card p-3">
            <p className="label mb-2 flex items-center gap-1.5">
              <BadgeDollarSign className="size-3.5" /> Cachê
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] text-ink-soft">Valor (R$)</span>
                <input inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="1.500,00" className={inputCls} />
              </label>
              <label className="block">
                <span className="text-[11px] text-ink-soft">Pagamento previsto</span>
                <input type="date" value={paymentDue} onChange={(e) => setPaymentDue(e.target.value)} className={inputCls} />
              </label>
            </div>
            {campaign?.feeCents ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => start(() => setCampaignPaid(campaign.id, !campaign.paid))}
                className={clsx(
                  "mt-3 flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-sm font-semibold",
                  campaign.paid ? "border border-line text-ink-soft" : "bg-forest text-paper",
                )}
              >
                {campaign.paid ? "Desmarcar pagamento" : (
                  <>
                    <Check className="size-4" /> Marcar como pago
                  </>
                )}
              </button>
            ) : null}
            {campaign?.paid && <p className="mt-2 text-center text-xs text-forest">✓ Pagamento recebido</p>}
          </div>
        )}

        {campaign && (
          <Deliverables campaign={campaign} delivs={delivs} today={today} onOpenItem={onOpenItem} />
        )}
        {!campaign && <p className="mb-4 text-xs text-ink-soft">Depois de criar, adicione os entregáveis (ex.: 1 Reels + 3 Stories).</p>}

        <Field label="Contato da marca / agência">
          <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Nome, WhatsApp, e-mail" className={inputCls} />
        </Field>
        <Field label="Briefing e combinados">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Mensagem principal, hashtags, menções, o que não pode…" className={clsx(inputCls, "resize-y")} />
        </Field>
        <Field label="Cor">
          <div className="flex gap-2">
            {CAMPAIGN_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="grid size-7 place-items-center rounded-full"
                style={{ background: c, boxShadow: color === c ? `0 0 0 2px var(--color-paper), 0 0 0 4px ${c}` : undefined }}
                aria-label={`Cor ${c}`}
              >
                {color === c && <Check className="size-3.5 text-paper" strokeWidth={3} />}
              </button>
            ))}
          </div>
        </Field>

        {error && <p className="mb-3 text-sm text-danger">{error}</p>}

        <div className="mt-auto flex items-center gap-2 pt-2">
          {campaign && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                confirm("Excluir esta campanha? Os posts continuam no Conteúdo, só ficam sem campanha.") &&
                start(async () => {
                  await deleteCampaign(campaign.id);
                  onClose();
                })
              }
              className="rounded-full p-2.5 text-danger hover:bg-danger/10"
              aria-label="Excluir campanha"
            >
              <Trash2 className="size-4" />
            </button>
          )}
          <button type="button" onClick={onClose} className="ml-auto rounded-full px-4 py-2 text-sm hover:bg-card">
            Cancelar
          </button>
          <button disabled={pending} className="rounded-full bg-forest px-5 py-2 text-sm font-semibold text-paper hover:bg-forest-soft disabled:opacity-60">
            {pending ? "Salvando…" : campaign ? "Salvar" : "Criar campanha"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Deliverables({
  campaign,
  delivs,
  today,
  onOpenItem,
}: {
  campaign: CampaignDTO;
  delivs: ContentDTO[];
  today: string;
  onOpenItem: (i: ContentDTO) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [platform, setPlatform] = useState<Platform>("instagram");
  const [fmt, setFmt] = useState("Reels");
  const [due, setDue] = useState(campaign.dueDate ?? "");
  const [qty, setQty] = useState(1);
  const [pending, start] = useTransition();

  function add() {
    start(async () => {
      for (let i = 0; i < qty; i++) {
        await addDeliverable(campaign.id, {
          platform,
          format: fmt,
          dueDate: due || null,
          title: qty > 1 ? `${campaign.brand || campaign.name}: ${fmt} ${i + 1}` : undefined,
        });
      }
      setAdding(false);
      setQty(1);
    });
  }

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="label">Entregáveis · {delivs.filter((x) => x.stage === "published").length}/{delivs.length} publicados</p>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-1 text-xs font-semibold text-terracotta-deep hover:underline">
            <Plus className="size-3.5" /> Entregável
          </button>
        )}
      </div>

      {adding && (
        <div className="mb-2 space-y-2 rounded-2xl border border-dashed border-terracotta/60 p-3">
          <div className="flex flex-wrap gap-1">
            {PLATFORMS.filter((p) => p.formats.length).slice(0, 5).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPlatform(p.id);
                  setFmt(p.formats[0]);
                }}
                className={clsx("rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", platform === p.id ? "text-paper" : "bg-card")}
                style={platform === p.id ? { background: p.color, borderColor: p.color } : { borderColor: "var(--color-line)" }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {platformMeta(platform).formats.map((f) => (
              <button key={f} type="button" onClick={() => setFmt(f)} className={clsx("rounded-lg border px-2 py-0.5 text-[11px]", fmt === f ? "border-forest bg-forest text-paper" : "border-line bg-card")}>
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <label className="block w-20">
              <span className="text-[11px] text-ink-soft">Quantos</span>
              <input type="number" min={1} max={20} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} className={inputCls} />
            </label>
            <label className="block flex-1">
              <span className="text-[11px] text-ink-soft">Prazo</span>
              <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className="rounded-full px-3 py-1.5 text-xs hover:bg-card">
              Cancelar
            </button>
            <button type="button" disabled={pending} onClick={add} className="rounded-full bg-forest px-4 py-1.5 text-xs font-semibold text-paper disabled:opacity-60">
              {pending ? "Adicionando…" : `Adicionar ${qty > 1 ? qty : ""}`}
            </button>
          </div>
        </div>
      )}

      {delivs.length === 0 && !adding && <p className="text-xs text-ink-soft">Nenhum entregável ainda.</p>}
      <ul className="space-y-1.5">
        {delivs.map((i) => {
          const due = dueInfo(i, today);
          return (
            <li key={i.id}>
              <button type="button" onClick={() => onOpenItem(i)} className="flex w-full items-center gap-2 rounded-xl border border-line/70 bg-[#f9f4ea] p-2.5 text-left hover:border-terracotta/40">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <PlatformChip platform={i.platform} />
                    <span className={clsx("truncate text-[13px] font-semibold", i.stage === "published" && "text-ink-soft line-through")}>{i.format || i.title}</span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
                    {stageMeta(i.stage).label}
                    {i.approval && i.stage !== "published" && <ApprovalChip approval={i.approval} />}
                    {due && <span className={clsx(due.tone === "late" && "font-semibold text-danger")}>{due.label}</span>}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none focus:border-terracotta";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <p className="label mb-1.5">{label}</p>
      {children}
    </div>
  );
}
