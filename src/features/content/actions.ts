"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { contentItems, projects } from "@/db/schema";
import { APP_TIMEZONE } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { utcToZoned, zonedToUtc } from "@/lib/tz";
import { isISODate } from "@/lib/week";
import { isPlatform, isStage, type Platform, type Stage } from "./types";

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
