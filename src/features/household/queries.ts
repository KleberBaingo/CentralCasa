import { and, asc, desc, eq, gt, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { invites, user } from "@/db/schema";

export type Member = { id: string; name: string; email: string; isOwner: boolean; color: string; initials: string };

const COLORS = ["#c8843a", "#5b58c4", "#3f5234", "#c56a92"];

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

/** Membros da casa: o dono e quem entrou por convite. */
export async function getMembers(ownerId: string): Promise<Member[]> {
  const rows = await db
    .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt })
    .from(user)
    .where(or(eq(user.id, ownerId), eq(user.householdOwnerId, ownerId)))
    .orderBy(asc(user.createdAt));
  return rows
    .sort((a, b) => (a.id === ownerId ? -1 : b.id === ownerId ? 1 : 0))
    .map((r, i) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      isOwner: r.id === ownerId,
      color: COLORS[i % COLORS.length],
      initials: initialsOf(r.name),
    }));
}

export async function getOpenInvites(ownerId: string) {
  return db
    .select({ id: invites.id, token: invites.token, expiresAt: invites.expiresAt })
    .from(invites)
    .where(and(eq(invites.ownerId, ownerId), isNull(invites.usedAt), gt(invites.expiresAt, new Date())))
    .orderBy(desc(invites.createdAt));
}
