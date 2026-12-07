import { and, count, eq, lte, ne } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { requireUser } from "@/lib/session";
import { todayISO } from "@/lib/dates";
import { BottomNav, Sidebar } from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  // Badge de "Tarefas": pendentes de hoje + atrasadas.
  const [{ value: openTasks }] = await db
    .select({ value: count() })
    .from(tasks)
    .where(and(eq(tasks.userId, user.id), ne(tasks.status, "done"), lte(tasks.date, todayISO())));

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] gap-6 p-4 pb-24 md:pb-4">
      <Sidebar userName={user.name} badges={{ "/tarefas": openTasks }} />
      <main className="min-w-0 flex-1 py-2">{children}</main>
      <BottomNav />
    </div>
  );
}
