import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth, findValidInvite } from "@/lib/auth";
import { InviteForm } from "./invite-form";

export const dynamic = "force-dynamic";

export default async function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await findValidInvite(token);
  const session = await auth.api.getSession({ headers: await headers() });

  let ownerName = "";
  if (inv) {
    const [o] = await db.select({ name: user.name }).from(user).where(eq(user.id, inv.ownerId));
    ownerName = o?.name.split(" ")[0] ?? "";
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="card w-full max-w-sm p-8">
        <div className="mb-5 text-center">
          <p className="text-4xl">🌰</p>
          <h1 className="font-serif text-4xl">
            Central<span className="italic text-terracotta">casa</span>
          </h1>
        </div>
        {!inv ? (
          <p className="text-center text-sm text-ink-soft">
            Este convite expirou ou já foi usado. Peça um link novo para quem te convidou.
          </p>
        ) : (
          <>
            <p className="mb-5 text-center text-sm">
              <b>{ownerName}</b> convidou você para dividir a central da casa: tarefas, agenda, hábitos e conteúdo.
            </p>
            <InviteForm token={token} loggedInAs={session?.user.name ?? null} />
          </>
        )}
      </div>
    </main>
  );
}
