import { headers } from "next/headers";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  campaigns,
  contentChecklistItems,
  contentItems,
  events,
  habitLogs,
  habits,
  projects,
  taskChecklistItems,
  tasks,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import { todayISO } from "@/lib/dates";

export const dynamic = "force-dynamic";

/** Baixa todos os dados da casa num arquivo JSON (backup manual). */
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response("Não autorizado", { status: 401 });
  const u = session.user as { id: string; householdOwnerId?: string | null };
  const owner = u.householdOwnerId ?? u.id;

  const [t, p, e, h, c, camp] = await Promise.all([
    db.select().from(tasks).where(eq(tasks.userId, owner)),
    db.select().from(projects).where(eq(projects.userId, owner)),
    db.select().from(events).where(eq(events.userId, owner)),
    db.select().from(habits).where(eq(habits.userId, owner)),
    db.select().from(contentItems).where(eq(contentItems.userId, owner)),
    db.select().from(campaigns).where(eq(campaigns.userId, owner)),
  ]);
  const [tc, hl, cc] = await Promise.all([
    t.length ? db.select().from(taskChecklistItems).where(inArray(taskChecklistItems.taskId, t.map((x) => x.id))) : [],
    h.length ? db.select().from(habitLogs).where(inArray(habitLogs.habitId, h.map((x) => x.id))) : [],
    c.length ? db.select().from(contentChecklistItems).where(inArray(contentChecklistItems.contentId, c.map((x) => x.id))) : [],
  ]);

  const data = {
    exportadoEm: new Date().toISOString(),
    tarefas: t,
    tarefasChecklist: tc,
    projetos: p,
    compromissos: e,
    habitos: h,
    habitosRegistros: hl,
    conteudos: c,
    conteudosChecklist: cc,
    campanhas: camp,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="centralcasa-${todayISO()}.json"`,
    },
  });
}
