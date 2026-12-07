import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

/** Use em páginas e server actions: devolve o usuário logado ou manda para /login. */
export async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session.user;
}
