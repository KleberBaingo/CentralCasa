import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

/** Garante que o "quem faz" é alguém da casa; senão, fica vazio. */
export async function validMember(ownerId: string, memberId: string | null | undefined) {
  if (!memberId) return null;
  const [m] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, memberId), or(eq(user.id, ownerId), eq(user.householdOwnerId, ownerId))));
  return m?.id ?? null;
}
