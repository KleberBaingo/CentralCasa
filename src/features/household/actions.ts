"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { invites, user } from "@/db/schema";
import { findValidInvite } from "@/lib/auth";
import { requireUser } from "@/lib/session";

async function requireOwner() {
  const u = await requireUser();
  if (u.actorId !== u.id) throw new Error("Só quem criou a casa pode gerenciar os convites.");
  return u;
}

/** Cria um link de convite válido por 7 dias. */
export async function createInvite() {
  const u = await requireOwner();
  const token = randomBytes(18).toString("base64url");
  await db.insert(invites).values({ ownerId: u.id, token, expiresAt: new Date(Date.now() + 7 * 86_400_000) });
  revalidatePath("/ajustes");
  return token;
}

export async function revokeInvite(id: string) {
  const u = await requireOwner();
  await db.delete(invites).where(and(eq(invites.id, id), eq(invites.ownerId, u.id)));
  revalidatePath("/ajustes");
}

/** Tira o acesso de um membro (ele continua com login, mas volta a ter uma central vazia só dele). */
export async function removeMember(memberId: string) {
  const u = await requireOwner();
  if (memberId === u.id) throw new Error("Você não pode remover a si mesmo.");
  await db
    .update(user)
    .set({ householdOwnerId: null })
    .where(and(eq(user.id, memberId), eq(user.householdOwnerId, u.id)));
  revalidatePath("/ajustes");
}

/** Chamado logo após o cadastro pelo link: liga a nova conta à casa de quem convidou. */
export async function acceptInvite(token: string) {
  const u = await requireUser();
  const inv = await findValidInvite(token);
  if (!inv) throw new Error("Este convite expirou ou já foi usado.");
  if (inv.ownerId === u.actorId) throw new Error("Este convite é seu.");
  await db.update(user).set({ householdOwnerId: inv.ownerId }).where(eq(user.id, u.actorId));
  await db.update(invites).set({ usedAt: new Date(), usedBy: u.actorId }).where(eq(invites.id, inv.id));
  revalidatePath("/", "layout");
}
