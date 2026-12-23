"use client";

import { createContext, useContext } from "react";
import clsx from "clsx";
import type { Member } from "@/features/household/queries";

const MembersContext = createContext<{ members: Member[]; meId: string }>({ members: [], meId: "" });

export function MembersProvider({ members, meId, children }: { members: Member[]; meId: string; children: React.ReactNode }) {
  return <MembersContext.Provider value={{ members, meId }}>{children}</MembersContext.Provider>;
}

export const useMembers = () => useContext(MembersContext);

/** Bolinha com as iniciais de quem faz. */
export function MemberAvatar({ id, size = 18 }: { id: string | null | undefined; size?: number }) {
  const { members } = useMembers();
  const m = members.find((x) => x.id === id);
  if (!m) return null;
  return (
    <span
      title={m.name}
      className="inline-grid shrink-0 place-items-center rounded-full font-sans font-semibold leading-none text-paper"
      style={{ background: m.color, width: size, height: size, fontSize: size * 0.45 }}
    >
      {m.initials}
    </span>
  );
}

/** Seletor "Quem faz" (só aparece quando há mais de um membro). */
export function MemberPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { members } = useMembers();
  if (members.length < 2) return null;
  return (
    <div className="mb-4">
      <p className="label mb-1.5">Quem faz</p>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={value === ""} onClick={() => onChange("")}>
          Qualquer um
        </Chip>
        {members.map((m) => (
          <Chip key={m.id} active={value === m.id} color={m.color} onClick={() => onChange(m.id)}>
            {m.name.split(" ")[0]}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Chip({ active, color, onClick, children }: { active: boolean; color?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx("rounded-full border px-3 py-1 text-xs font-semibold transition", active ? "text-paper" : "bg-card hover:bg-card-strong")}
      style={active ? { background: color ?? "var(--color-forest)", borderColor: color ?? "var(--color-forest)" } : { borderColor: "var(--color-line)" }}
    >
      {children}
    </button>
  );
}
