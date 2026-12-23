"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, isNull, lt, ne, sql } from "drizzle-orm";
import { todayISO } from "@/lib/dates";
import { db } from "@/db";
import { projects, taskChecklistItems, tasks } from "@/db/schema";
import { validMember } from "@/features/household/validate";
import { requireUser } from "@/lib/session";
import { isISODate, isRecurrence, nextOccurrence, type Recurrence } from "@/lib/week";
import { PERIODS, PROJECT_COLORS, type ChecklistItemDTO, type Period, type TaskStatus } from "./types";

/* ───────────── validação simples ───────────── */

const isPeriod = (v: unknown): v is Period => PERIODS.some((p) => p.id === v);
const isStatus = (v: unknown): v is TaskStatus => v === "todo" || v === "doing" || v === "done";
const cleanTitle = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 300) : "");

function refresh() {
  revalidatePath("/", "layout"); // atualiza Início, badge da sidebar e Tarefas
}

async function ownTask(userId: string, id: string) {
  const [t] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)));
  if (!t) throw new Error("Tarefa não encontrada");
  return t;
}

function sameSection(userId: string, date: string | null, period: Period) {
  return and(eq(tasks.userId, userId), date ? eq(tasks.date, date) : isNull(tasks.date), eq(tasks.period, period));
}

async function nextPosition(userId: string, date: string | null, period: Period) {
  const [r] = await db
    .select({ max: sql<number>`coalesce(max(${tasks.position}), -1)::int` })
    .from(tasks)
    .where(sameSection(userId, date, period));
  return r.max + 1;
}

/* ───────────── tarefas ───────────── */

export type TaskInput = {
  title: string;
  notes?: string | null;
  status?: TaskStatus;
  date?: string | null;
  period?: Period;
  projectId?: string | null;
  assigneeId?: string | null;
  recurrence?: Recurrence | null;
};

export async function createTask(input: TaskInput) {
  const user = await requireUser();
  const title = cleanTitle(input.title);
  if (!title) throw new Error("Dê um título para a tarefa");
  const date = isISODate(input.date) ? input.date : null;
  const period = isPeriod(input.period) ? input.period : "any";

  const [row] = await db
    .insert(tasks)
    .values({
      userId: user.id,
      title,
      notes: input.notes?.trim() || null,
      status: isStatus(input.status) ? input.status : "todo",
      date,
      period,
      projectId: await validProject(user.id, input.projectId),
      assigneeId: await validMember(user.id, input.assigneeId),
      recurrence: isRecurrence(input.recurrence) ? input.recurrence : null,
      position: await nextPosition(user.id, date, period),
    })
    .returning({ id: tasks.id });
  refresh();
  return row.id;
}

export async function updateTask(id: string, patch: Partial<TaskInput>) {
  const user = await requireUser();
  const current = await ownTask(user.id, id);

  const values: Partial<typeof tasks.$inferInsert> = { updatedAt: new Date() };
  if (patch.title !== undefined) {
    const title = cleanTitle(patch.title);
    if (!title) throw new Error("Dê um título para a tarefa");
    values.title = title;
  }
  if (patch.notes !== undefined) values.notes = patch.notes?.trim() || null;
  if (patch.date !== undefined) values.date = isISODate(patch.date) ? patch.date : null;
  if (patch.period !== undefined && isPeriod(patch.period)) values.period = patch.period;
  if (patch.projectId !== undefined) values.projectId = await validProject(user.id, patch.projectId);
  if (patch.assigneeId !== undefined) values.assigneeId = await validMember(user.id, patch.assigneeId);
  if (patch.recurrence !== undefined) values.recurrence = isRecurrence(patch.recurrence) ? patch.recurrence : null;

  // Mudou de dia/período? vai para o fim da nova caixinha.
  const newDate = values.date !== undefined ? values.date : current.date;
  const newPeriod = values.period ?? current.period;
  if (newDate !== current.date || newPeriod !== current.period) {
    values.position = await nextPosition(user.id, newDate ?? null, newPeriod);
  }

  await db.update(tasks).set(values).where(eq(tasks.id, id));

  if (patch.status !== undefined && isStatus(patch.status) && patch.status !== current.status) {
    await applyStatus(user.id, id, patch.status);
  }
  refresh();
}

export async function setTaskStatus(id: string, status: TaskStatus) {
  const user = await requireUser();
  await ownTask(user.id, id);
  if (!isStatus(status)) throw new Error("Status inválido");
  await applyStatus(user.id, id, status);
  refresh();
}

/** Muda o status e, se a tarefa se repete, cria a próxima ocorrência ao concluir. */
async function applyStatus(userId: string, id: string, status: TaskStatus) {
  const [t] = await db
    .update(tasks)
    .set({ status, completedAt: status === "done" ? new Date() : null, updatedAt: new Date() })
    .where(eq(tasks.id, id))
    .returning();

  if (status === "done" && t.recurrence && isRecurrence(t.recurrence) && t.date) {
    const date = nextOccurrence(t.date, t.recurrence);
    // Evita duplicar se a tarefa for desmarcada e marcada de novo.
    const [exists] = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.title, t.title), eq(tasks.date, date), ne(tasks.id, t.id)));
    if (!exists) {
      const [created] = await db
        .insert(tasks)
        .values({
          userId,
          title: t.title,
          notes: t.notes,
          date,
          period: t.period,
          projectId: t.projectId,
          assigneeId: t.assigneeId,
          recurrence: t.recurrence,
          position: await nextPosition(userId, date, t.period),
        })
        .returning({ id: tasks.id });
      // Copia o checklist (desmarcado) para a próxima ocorrência.
      const items = await db
        .select()
        .from(taskChecklistItems)
        .where(eq(taskChecklistItems.taskId, t.id))
        .orderBy(asc(taskChecklistItems.position));
      if (items.length) {
        await db
          .insert(taskChecklistItems)
          .values(items.map((i) => ({ taskId: created.id, text: i.text, position: i.position })));
      }
    }
  }
}

/** Arrastar e soltar: coloca a tarefa no dia/período informado, na posição `index`. */
export async function moveTask(id: string, date: string | null, period: Period, index: number) {
  const user = await requireUser();
  await ownTask(user.id, id);
  const targetDate = isISODate(date) ? date : null;
  if (!isPeriod(period)) throw new Error("Período inválido");

  const siblings = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(sameSection(user.id, targetDate, period), ne(tasks.id, id)))
    .orderBy(asc(tasks.position), asc(tasks.createdAt));

  const ordered = siblings.map((s) => s.id);
  ordered.splice(Math.max(0, Math.min(index, ordered.length)), 0, id);

  await db.transaction(async (tx) => {
    await tx.update(tasks).set({ date: targetDate, period, updatedAt: new Date() }).where(eq(tasks.id, id));
    for (const [position, taskId] of ordered.entries()) {
      await tx.update(tasks).set({ position }).where(eq(tasks.id, taskId));
    }
  });
  refresh();
}

export async function deleteTask(id: string) {
  const user = await requireUser();
  await ownTask(user.id, id);
  await db.delete(tasks).where(eq(tasks.id, id));
  refresh();
}

/* ───────────── checklist ───────────── */

export async function getChecklist(taskId: string): Promise<ChecklistItemDTO[]> {
  const user = await requireUser();
  await ownTask(user.id, taskId);
  return db
    .select({ id: taskChecklistItems.id, text: taskChecklistItems.text, done: taskChecklistItems.done })
    .from(taskChecklistItems)
    .where(eq(taskChecklistItems.taskId, taskId))
    .orderBy(asc(taskChecklistItems.position), asc(taskChecklistItems.id));
}

export async function addChecklistItem(taskId: string, text: string) {
  const user = await requireUser();
  await ownTask(user.id, taskId);
  const clean = cleanTitle(text);
  if (!clean) return;
  const [r] = await db
    .select({ max: sql<number>`coalesce(max(${taskChecklistItems.position}), -1)::int` })
    .from(taskChecklistItems)
    .where(eq(taskChecklistItems.taskId, taskId));
  await db.insert(taskChecklistItems).values({ taskId, text: clean, position: r.max + 1 });
  refresh();
}

async function ownItem(userId: string, itemId: string) {
  const [row] = await db
    .select({ id: taskChecklistItems.id, done: taskChecklistItems.done })
    .from(taskChecklistItems)
    .innerJoin(tasks, eq(tasks.id, taskChecklistItems.taskId))
    .where(and(eq(taskChecklistItems.id, itemId), eq(tasks.userId, userId)));
  if (!row) throw new Error("Item não encontrado");
  return row;
}

export async function toggleChecklistItem(itemId: string) {
  const user = await requireUser();
  const item = await ownItem(user.id, itemId);
  await db.update(taskChecklistItems).set({ done: !item.done }).where(eq(taskChecklistItems.id, itemId));
  refresh();
}

export async function deleteChecklistItem(itemId: string) {
  const user = await requireUser();
  await ownItem(user.id, itemId);
  await db.delete(taskChecklistItems).where(eq(taskChecklistItems.id, itemId));
  refresh();
}

/* ───────────── projetos ───────────── */

async function validProject(userId: string, projectId: string | null | undefined) {
  if (!projectId) return null;
  const [p] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
  return p?.id ?? null;
}

export async function createProject(name: string) {
  const user = await requireUser();
  const clean = cleanTitle(name).slice(0, 60);
  if (!clean) throw new Error("Dê um nome ao projeto");
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(projects)
    .where(eq(projects.userId, user.id));
  const [p] = await db
    .insert(projects)
    .values({ userId: user.id, name: clean, color: PROJECT_COLORS[n % PROJECT_COLORS.length] })
    .returning({ id: projects.id, name: projects.name, color: projects.color });
  refresh();
  return p;
}

/* ───────────── pendências ───────────── */

/** Move todas as tarefas atrasadas (não concluídas) para hoje, mantendo o período. */
export async function rescheduleOverdueToToday() {
  const user = await requireUser();
  const today = todayISO();
  const overdue = await db
    .select({ id: tasks.id, period: tasks.period })
    .from(tasks)
    .where(and(eq(tasks.userId, user.id), lt(tasks.date, today), ne(tasks.status, "done")))
    .orderBy(asc(tasks.date), asc(tasks.position));
  for (const t of overdue) {
    await db
      .update(tasks)
      .set({ date: today, position: await nextPosition(user.id, today, t.period), updatedAt: new Date() })
      .where(eq(tasks.id, t.id));
  }
  refresh();
  return overdue.length;
}
