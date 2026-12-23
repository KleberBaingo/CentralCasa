import { and, asc, eq, gte, inArray, isNull, lt, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { projects, taskChecklistItems, tasks } from "@/db/schema";
import { isRecurrence, type ISODate } from "@/lib/week";
import type { ProjectDTO, TaskDTO } from "./types";

type TaskRow = typeof tasks.$inferSelect;

async function withChecklistCounts(rows: TaskRow[]): Promise<TaskDTO[]> {
  const ids = rows.map((r) => r.id);
  const counts = ids.length
    ? await db
        .select({
          taskId: taskChecklistItems.taskId,
          total: sql<number>`count(*)::int`,
          done: sql<number>`count(*) filter (where ${taskChecklistItems.done})::int`,
        })
        .from(taskChecklistItems)
        .where(inArray(taskChecklistItems.taskId, ids))
        .groupBy(taskChecklistItems.taskId)
    : [];
  const byTask = new Map(counts.map((c) => [c.taskId, c]));

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    notes: r.notes,
    status: r.status,
    date: r.date,
    period: r.period,
    position: r.position,
    projectId: r.projectId,
    assigneeId: r.assigneeId,
    recurrence: isRecurrence(r.recurrence) ? r.recurrence : null,
    checklistDone: byTask.get(r.id)?.done ?? 0,
    checklistTotal: byTask.get(r.id)?.total ?? 0,
  }));
}

const order = [asc(tasks.position), asc(tasks.createdAt)];

export async function getTaskBoard(userId: string, from: ISODate, to: ISODate, today: ISODate) {
  const [week, overdue, inbox, projectRows] = await Promise.all([
    db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), gte(tasks.date, from), lte(tasks.date, to)))
      .orderBy(...order),
    db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), lt(tasks.date, today), ne(tasks.status, "done")))
      .orderBy(asc(tasks.date), ...order),
    db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), isNull(tasks.date), ne(tasks.status, "done")))
      .orderBy(...order),
    db
      .select({ id: projects.id, name: projects.name, color: projects.color })
      .from(projects)
      .where(and(eq(projects.userId, userId), eq(projects.archived, false)))
      .orderBy(asc(projects.name)),
  ]);

  // Uma atrasada pode estar também no intervalo visível: remove duplicadas.
  const unique = [...new Map([...week, ...overdue, ...inbox].map((t) => [t.id, t])).values()];
  return {
    tasks: await withChecklistCounts(unique),
    projects: projectRows satisfies ProjectDTO[],
  };
}
