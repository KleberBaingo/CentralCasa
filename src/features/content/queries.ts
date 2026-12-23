import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { campaigns, contentChecklistItems, contentItems, projects } from "@/db/schema";
import { APP_TIMEZONE } from "@/lib/dates";
import { utcToZoned, zonedToUtc } from "@/lib/tz";
import { addDaysISO } from "@/lib/week";
import type { CampaignDTO, ContentDTO } from "./types";

type Row = typeof contentItems.$inferSelect;

export function toContentDTO(r: Row, now = new Date(), counts?: { done: number; total: number }): ContentDTO {
  const local = r.scheduledAt ? utcToZoned(r.scheduledAt, APP_TIMEZONE) : null;
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    platform: r.platform,
    format: r.format,
    stage: r.stage,
    score: r.score,
    position: r.position,
    projectId: r.projectId,
    campaignId: r.campaignId,
    assigneeId: r.assigneeId,
    approval: r.approval,
    dueDate: r.dueDate,
    link: r.link,
    coverUrl: r.coverUrl,
    scheduledDate: local?.date ?? null,
    scheduledTime: local?.time ?? null,
    late: Boolean(r.scheduledAt && r.scheduledAt < now && r.stage !== "published"),
    checklistDone: counts?.done ?? 0,
    checklistTotal: counts?.total ?? 0,
  };
}

export function toCampaignDTO(c: typeof campaigns.$inferSelect): CampaignDTO {
  return {
    id: c.id,
    name: c.name,
    brand: c.brand,
    kind: c.kind,
    status: c.status,
    color: c.color,
    dueDate: c.dueDate,
    feeCents: c.feeCents,
    paymentDue: c.paymentDue,
    paid: Boolean(c.paidAt),
    contact: c.contact,
    notes: c.notes,
  };
}

async function checklistCounts(ids: string[]) {
  if (!ids.length) return new Map<string, { done: number; total: number }>();
  const rows = await db
    .select({
      id: contentChecklistItems.contentId,
      total: sql<number>`count(*)::int`,
      done: sql<number>`count(*) filter (where ${contentChecklistItems.done})::int`,
    })
    .from(contentChecklistItems)
    .where(inArray(contentChecklistItems.contentId, ids))
    .groupBy(contentChecklistItems.contentId);
  return new Map(rows.map((r) => [r.id, { done: r.done, total: r.total }]));
}

export async function getCampaigns(userId: string) {
  const rows = await db.select().from(campaigns).where(eq(campaigns.userId, userId)).orderBy(desc(campaigns.createdAt));
  return rows.map(toCampaignDTO);
}

export async function getContent(userId: string) {
  const [rows, projectRows, campaignList] = await Promise.all([
    db
      .select()
      .from(contentItems)
      .where(eq(contentItems.userId, userId))
      .orderBy(asc(contentItems.position), asc(contentItems.createdAt)),
    db
      .select({ id: projects.id, name: projects.name, color: projects.color })
      .from(projects)
      .where(and(eq(projects.userId, userId), eq(projects.archived, false)))
      .orderBy(asc(projects.name)),
    getCampaigns(userId),
  ]);
  const counts = await checklistCounts(rows.map((r) => r.id));
  const now = new Date();
  return {
    items: rows.map((r) => toContentDTO(r, now, counts.get(r.id))),
    projects: projectRows,
    campaigns: campaignList,
  };
}

/** Posts agendados entre duas datas locais (para Agenda e Início). */
export async function getScheduledContent(userId: string, from: string, to: string) {
  const rows = await db
    .select()
    .from(contentItems)
    .where(
      and(
        eq(contentItems.userId, userId),
        gte(contentItems.scheduledAt, zonedToUtc(from, "00:00", APP_TIMEZONE)),
        lt(contentItems.scheduledAt, zonedToUtc(addDaysISO(to, 1), "00:00", APP_TIMEZONE)),
      ),
    )
    .orderBy(asc(contentItems.scheduledAt));
  const now = new Date();
  return rows.map((r) => toContentDTO(r, now));
}
