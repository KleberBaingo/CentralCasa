import Link from "next/link";
import { and, count, eq, lte, ne } from "drizzle-orm";
import { Settings } from "lucide-react";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { MembersProvider } from "@/components/members";
import { BottomNav, Sidebar } from "@/components/sidebar";
import { getMembers } from "@/features/household/queries";
import { todayISO } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const [[{ value: openTasks }], members] = await Promise.all([
    // Badge de "Tarefas": pendentes de hoje + atrasadas.
    db
      .select({ value: count() })
      .from(tasks)
      .where(and(eq(tasks.userId, user.id), ne(tasks.status, "done"), lte(tasks.date, todayISO()))),
    getMembers(user.id),
  ]);

  return (
    <MembersProvider members={members} meId={user.actorId}>
      <div className="mx-auto flex min-h-screen max-w-[1400px] gap-6 p-4 pb-24 md:pb-4">
        <Sidebar userName={user.name} badges={{ "/tarefas": openTasks }} />
        <main className="relative min-w-0 flex-1 py-2">
          {/* Atalho para Ajustes no celular (no computador fica no rodapé da barra lateral) */}
          <Link
            href="/ajustes"
            aria-label="Ajustes"
            className="absolute right-0 top-1 grid size-9 place-items-center rounded-full border border-line bg-card text-ink-soft md:hidden"
          >
            <Settings className="size-4" />
          </Link>
          {children}
        </main>
        <BottomNav />
      </div>
    </MembersProvider>
  );
}
