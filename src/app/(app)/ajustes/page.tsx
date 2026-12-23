import { PageHeader } from "@/components/page-header";
import { getMembers, getOpenInvites } from "@/features/household/queries";
import { requireUser } from "@/lib/session";
import { SettingsView } from "./settings-view";

export const dynamic = "force-dynamic";

export default async function AjustesPage() {
  const u = await requireUser();
  const [members, openInvites] = await Promise.all([getMembers(u.id), getOpenInvites(u.id)]);
  return (
    <>
      <PageHeader title="Ajustes" subtitle="Casa e conta" crumb="Ajustes" />
      <SettingsView
        members={members}
        invites={openInvites.map((i) => ({ id: i.id, token: i.token, expiresAt: i.expiresAt.toISOString() }))}
        isOwner={u.actorId === u.id}
        meId={u.actorId}
      />
    </>
  );
}
