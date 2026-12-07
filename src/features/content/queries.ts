import { and, asc, eq, gte, lt } from "drizzle-orm";
import { db } from "@/db";
import { contentItems, projects } from "@/db/schema";
import { APP_TIMEZONE } from "@/lib/dates";
import { utcToZoned, zonedToUtc } from "@/lib/tz";
import { addDaysISO } from "@/lib/week";
import type { ContentDTO } from "./types";

type Row = typeof contentItems.$inferSelect;

export function toContentDTO(r: Row, now = new Date()): ContentDTO {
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
    link: r.link,
    coverUrl: r.coverUrl,
    scheduledDate: local?.date ?? null,
    scheduledTime: local?.time ?? null,
    late: Boolean(r.scheduledAt && r.scheduledAt < now && r.stage !== "published"),
  };
}

export async function getContent(userId: string) {
  const [rows, projectRows] = await Promise.all([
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
  ]);
  const now = new Date();
  return { items: rows.map((r) => toContentDTO(r, now)), projects: projectRows };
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
