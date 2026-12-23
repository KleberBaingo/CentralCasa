"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { campaigns, contentChecklistItems, contentItems, projects } from "@/db/schema";
import { validMember } from "@/features/household/validate";
import { APP_TIMEZONE } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { utcToZoned, zonedToUtc } from "@/lib/tz";
import { isISODate } from "@/lib/week";
import { CAMPAIGN_COLORS, CAMPAIGN_STATUSES, isApproval, isPlatform, isStage, type Approval, type CampaignKind, type CampaignStatus, type Platform, type Stage } from "./types";

export type ContentInput = {
  title: string;
  description?: string | null;
  platform?: Platform;
  format?: string | null;
  stage?: Stage;
  score?: number | null;
  projectId?: string | null;
  link?: string | null;
  coverUrl?: string | null;
  scheduledDate?: string | null;
  scheduledTime?: string | null;
  campaignId?: string | null;
  assigneeId?: string | null;
  approval?: Approval | null;
  dueDate?: string | null;
};

const isTime = (v: unknown): v is string => typeof v === "string" && /^\d{2}:\d{2}$/.test(v);
const cleanUrl = (v: unknown) => (typeof v === "string" && /^https?:\/\/\S+$/i.test(v.trim()) ? v.trim().slice(0, 1000) : null);

function refresh() {
  revalidatePath("/", "layout");
}

async function own(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(contentItems)
    .where(and(eq(contentItems.id, id), eq(contentItems.userId, userId)));
  if (!row) throw new Error("Conteúdo não encontrado");
  return row;
}

async function validProject(userId: string, id: string | null | undefined) {
  if (!id) return null;
  const [p] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.id, id), eq(projects.userId, userId)));
  return p?.id ?? null;
}

async function validCampaign(userId: string, id: string | null | undefined) {
  if (!id) return null;
  const [c] = await db.select({ id: campaigns.id }).from(campaigns).where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)));
  return c?.id ?? null;
}

async function nextPosition(userId: string, stage: Stage) {
  const [r] = await db
    .select({ max: sql<number>`coalesce(max(${contentItems.position}), -1)::int` })
    .from(contentItems)
    .where(and(eq(contentItems.userId, userId), eq(contentItems.stage, stage)));
  return r.max + 1;
}

async function values(userId: string, input: Partial<ContentInput>) {
  const v: Partial<typeof contentItems.$inferInsert> = { updatedAt: new Date() };
  if (input.title !== undefined) {
    const title = String(input.title).trim().slice(0, 300);
    if (!title) throw new Error("Dê um título ao conteúdo");
    v.title = title;
  }
  if (input.description !== undefined) v.description = input.description?.trim() || null;
  if (input.platform !== undefined && isPlatform(input.platform)) v.platform = input.platform;
  if (input.format !== undefined) v.format = input.format?.trim().slice(0, 40) || null;
  if (input.score !== undefined)
    v.score = input.score === null || Number.isNaN(Number(input.score)) ? null : Math.min(10, Math.max(0, Math.round(Number(input.score))));
  if (input.projectId !== undefined) v.projectId = await validProject(userId, input.projectId);
  if (input.campaignId !== undefined) v.campaignId = await validCampaign(userId, input.campaignId);
  if (input.assigneeId !== undefined) v.assigneeId = await validMember(userId, input.assigneeId);
  if (input.approval !== undefined) v.approval = isApproval(input.approval) ? input.approval : null;
  if (input.dueDate !== undefined) v.dueDate = isISODate(input.dueDate) ? input.dueDate : null;
  if (input.link !== undefined) v.link = cleanUrl(input.link);
  if (input.coverUrl !== undefined) v.coverUrl = cleanUrl(input.coverUrl);
  if (input.scheduledDate !== undefined) {
    v.scheduledAt = isISODate(input.scheduledDate)
      ? zonedToUtc(input.scheduledDate, isTime(input.scheduledTime) ? input.scheduledTime : "09:00", APP_TIMEZONE)
      : null;
  }
  return v;
}

export async function createContent(input: ContentInput) {
  const user = await requireUser();
  const stage = isStage(input.stage) ? input.stage : "idea";
  const v = await values(user.id, input);
  if (!v.title) throw new Error("Dê um título ao conteúdo");
  await db.insert(contentItems).values({
    ...v,
    title: v.title,
    userId: user.id,
    stage,
    publishedAt: stage === "published" ? new Date() : null,
    position: await nextPosition(user.id, stage),
  });
  refresh();
}

export async function updateContent(id: string, input: Partial<ContentInput>) {
  const user = await requireUser();
  const current = await own(user.id, id);
  const v = await values(user.id, input);
  if (input.stage !== undefined && isStage(input.stage) && input.stage !== current.stage) {
    v.stage = input.stage;
    v.position = await nextPosition(user.id, input.stage);
    v.publishedAt = input.stage === "published" ? (current.publishedAt ?? new Date()) : null;
  }
  await db.update(contentItems).set(v).where(eq(contentItems.id, id));
  refresh();
}

/** Arrastar no kanban: muda de etapa e posição. */
export async function moveContent(id: string, stage: Stage, index: number) {
  const user = await requireUser();
  const current = await own(user.id, id);
  if (!isStage(stage)) throw new Error("Etapa inválida");
  const siblings = await db
    .select({ id: contentItems.id })
    .from(contentItems)
    .where(and(eq(contentItems.userId, user.id), eq(contentItems.stage, stage), ne(contentItems.id, id)))
    .orderBy(asc(contentItems.position), asc(contentItems.createdAt));
  const ordered = siblings.map((s) => s.id);
  ordered.splice(Math.max(0, Math.min(index, ordered.length)), 0, id);

  await db.transaction(async (tx) => {
    await tx
      .update(contentItems)
      .set({
        stage,
        updatedAt: new Date(),
        publishedAt: stage === "published" ? (current.publishedAt ?? new Date()) : null,
      })
      .where(eq(contentItems.id, id));
    for (const [position, cid] of ordered.entries()) {
      await tx.update(contentItems).set({ position }).where(eq(contentItems.id, cid));
    }
  });
  refresh();
}

/** Calendário: muda o dia mantendo o horário. */
export async function rescheduleContent(id: string, date: string) {
  const user = await requireUser();
  const row = await own(user.id, id);
  if (!isISODate(date)) return;
  const time = row.scheduledAt ? utcToZoned(row.scheduledAt, APP_TIMEZONE).time : "09:00";
  await db
    .update(contentItems)
    .set({ scheduledAt: zonedToUtc(date, time, APP_TIMEZONE), updatedAt: new Date() })
    .where(eq(contentItems.id, id));
  refresh();
}

export async function deleteContent(id: string) {
  const user = await requireUser();
  await own(user.id, id);
  await db.delete(contentItems).where(eq(contentItems.id, id));
  refresh();
}

/* ───────────── checklist de itens ───────────── */

async function ownItem(userId: string, itemId: string) {
  const [row] = await db
    .select({ id: contentChecklistItems.id, done: contentChecklistItems.done })
    .from(contentChecklistItems)
    .innerJoin(contentItems, eq(contentItems.id, contentChecklistItems.contentId))
    .where(and(eq(contentChecklistItems.id, itemId), eq(contentItems.userId, userId)));
  if (!row) throw new Error("Item não encontrado");
  return row;
}

export async function getContentChecklist(contentId: string) {
  const user = await requireUser();
  await own(user.id, contentId);
  return db
    .select({ id: contentChecklistItems.id, text: contentChecklistItems.text, done: contentChecklistItems.done })
    .from(contentChecklistItems)
    .where(eq(contentChecklistItems.contentId, contentId))
    .orderBy(asc(contentChecklistItems.position), asc(contentChecklistItems.id));
}

export async function addContentChecklistItem(contentId: string, text: string) {
  const user = await requireUser();
  await own(user.id, contentId);
  const clean = String(text ?? "").trim().slice(0, 200);
  if (!clean) return;
  const [r] = await db
    .select({ max: sql<number>`coalesce(max(${contentChecklistItems.position}), -1)::int` })
    .from(contentChecklistItems)
    .where(eq(contentChecklistItems.contentId, contentId));
  await db.insert(contentChecklistItems).values({ contentId, text: clean, position: r.max + 1 });
  refresh();
}

export async function toggleContentChecklistItem(itemId: string) {
  const user = await requireUser();
  const item = await ownItem(user.id, itemId);
  await db.update(contentChecklistItems).set({ done: !item.done }).where(eq(contentChecklistItems.id, itemId));
  refresh();
}

export async function deleteContentChecklistItem(itemId: string) {
  const user = await requireUser();
  await ownItem(user.id, itemId);
  await db.delete(contentChecklistItems).where(eq(contentChecklistItems.id, itemId));
  refresh();
}

/* ───────────── campanhas / publis ───────────── */

export type CampaignInput = {
  name: string;
  brand?: string | null;
  kind?: CampaignKind;
  status?: CampaignStatus;
  color?: string;
  dueDate?: string | null;
  /** Valor em reais (ex.: 1500.5). */
  fee?: number | null;
  paymentDue?: string | null;
  contact?: string | null;
  notes?: string | null;
};

function campaignValues(input: Partial<CampaignInput>) {
  const v: Partial<typeof campaigns.$inferInsert> = {};
  if (input.name !== undefined) {
    const name = String(input.name).trim().slice(0, 120);
    if (!name) throw new Error("Dê um nome à campanha");
    v.name = name;
  }
  if (input.brand !== undefined) v.brand = input.brand?.trim().slice(0, 120) || null;
  if (input.kind !== undefined) v.kind = input.kind === "projeto" ? "projeto" : "publi";
  if (input.status !== undefined && CAMPAIGN_STATUSES.some((s) => s.id === input.status)) v.status = input.status;
  if (input.color !== undefined && CAMPAIGN_COLORS.includes(input.color)) v.color = input.color;
  if (input.dueDate !== undefined) v.dueDate = isISODate(input.dueDate) ? input.dueDate : null;
  if (input.fee !== undefined) v.feeCents = input.fee === null || Number.isNaN(Number(input.fee)) ? null : Math.max(0, Math.round(Number(input.fee) * 100));
  if (input.paymentDue !== undefined) v.paymentDue = isISODate(input.paymentDue) ? input.paymentDue : null;
  if (input.contact !== undefined) v.contact = input.contact?.trim().slice(0, 300) || null;
  if (input.notes !== undefined) v.notes = input.notes?.trim() || null;
  return v;
}

async function ownCampaign(userId: string, id: string) {
  const [c] = await db.select().from(campaigns).where(and(eq(campaigns.id, id), eq(campaigns.userId, userId)));
  if (!c) throw new Error("Campanha não encontrada");
  return c;
}

export async function createCampaign(input: CampaignInput) {
  const user = await requireUser();
  const v = campaignValues(input);
  if (!v.name) throw new Error("Dê um nome à campanha");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(campaigns).where(eq(campaigns.userId, user.id));
  const [c] = await db
    .insert(campaigns)
    .values({ color: CAMPAIGN_COLORS[n % CAMPAIGN_COLORS.length], ...v, name: v.name, userId: user.id })
    .returning({ id: campaigns.id, name: campaigns.name, color: campaigns.color, kind: campaigns.kind, brand: campaigns.brand });
  refresh();
  return c;
}

export async function updateCampaign(id: string, input: Partial<CampaignInput>) {
  const user = await requireUser();
  await ownCampaign(user.id, id);
  await db.update(campaigns).set(campaignValues(input)).where(eq(campaigns.id, id));
  refresh();
}

export async function setCampaignPaid(id: string, paid: boolean) {
  const user = await requireUser();
  await ownCampaign(user.id, id);
  await db.update(campaigns).set({ paidAt: paid ? new Date() : null }).where(eq(campaigns.id, id));
  refresh();
}

/** Exclui a campanha; os posts continuam existindo, só ficam sem campanha. */
export async function deleteCampaign(id: string) {
  const user = await requireUser();
  await ownCampaign(user.id, id);
  await db.delete(campaigns).where(eq(campaigns.id, id));
  refresh();
}

/** Cria um entregável (post) já ligado à campanha. */
export async function addDeliverable(campaignId: string, input: { platform: Platform; format: string; dueDate?: string | null; title?: string }) {
  const user = await requireUser();
  const c = await ownCampaign(user.id, campaignId);
  const platform = isPlatform(input.platform) ? input.platform : "instagram";
  const format = String(input.format ?? "").trim().slice(0, 40) || null;
  const title = (input.title?.trim() || `${c.brand ?? c.name}: ${format ?? "post"}`).slice(0, 300);
  await db.insert(contentItems).values({
    userId: user.id,
    title,
    platform,
    format,
    stage: "idea",
    campaignId: c.id,
    approval: c.kind === "publi" ? "pendente" : null,
    dueDate: isISODate(input.dueDate) ? input.dueDate : c.dueDate,
    position: await nextPosition(user.id, "idea"),
  });
  refresh();
}
