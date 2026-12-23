import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

type SessionUser = { id: string; name: string; email: string; householdOwnerId?: string | null };

/**
 * Use em páginas e server actions: devolve o usuário logado ou manda para /login.
 *
 * CASA COMPARTILHADA: `id` é o id do DONO DA CASA — todos os dados (tarefas, agenda,
 * conteúdo…) são gravados e lidos com ele, então os dois membros veem a mesma coisa.
 * Para saber QUEM está usando o app agora, use `actorId`.
 */
export async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const u = session.user as SessionUser;
  return { ...u, id: u.householdOwnerId ?? u.id, actorId: u.id };
}
