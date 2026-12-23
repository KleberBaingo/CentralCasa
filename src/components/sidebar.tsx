"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { CircleHelp, LogOut, Settings } from "lucide-react";
import { NAV_ITEMS } from "./nav";
import { authClient } from "@/lib/auth-client";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Sidebar({ userName, badges }: { userName: string; badges?: Record<string, number> }) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="card sticky top-4 hidden h-[calc(100vh-2rem)] w-60 shrink-0 flex-col p-4 md:flex">
      <div className="mb-6 flex items-center gap-2 px-2 pt-2">
        <span className="grid size-8 place-items-center rounded-full bg-forest text-sm text-paper">🌰</span>
        <span className="font-serif text-2xl">
          Central<span className="italic text-terracotta">casa</span>
        </span>
      </div>

      <p className="label mb-2 px-2">Sua central</p>
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          const badge = badges?.[href];
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                "flex items-center gap-3 rounded-xl px-3 py-1.5 font-serif text-[19px] transition",
                active ? "bg-paper italic shadow-sm ring-1 ring-line" : "hover:bg-card-strong",
              )}
            >
              <Icon className="size-[18px] text-terracotta" strokeWidth={1.75} />
              <span className="flex-1">{label}</span>
              {badge ? (
                <span className="rounded-md bg-terracotta/85 px-1.5 font-sans text-[11px] font-semibold not-italic text-paper">{badge}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center justify-between border-t border-line px-2 pt-4 text-sm">
        <span className="truncate text-ink-soft">{userName}</span>
        <Link
          href="/ajuda"
          className={clsx("ml-auto rounded-lg p-1.5 hover:bg-card-strong", pathname.startsWith("/ajuda") && "bg-paper")}
          title="Ajuda"
          aria-label="Ajuda"
        >
          <CircleHelp className="size-4" />
        </Link>
        <Link
          href="/ajustes"
          className={clsx("rounded-lg p-1.5 hover:bg-card-strong", pathname.startsWith("/ajustes") && "bg-paper")}
          title="Ajustes"
          aria-label="Ajustes"
        >
          <Settings className="size-4" />
        </Link>
        <button onClick={logout} className="rounded-lg p-1.5 hover:bg-card-strong" title="Sair">
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  );
}

/** Barra inferior para o celular. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-card/95 py-2 backdrop-blur md:hidden">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={clsx(
            "flex flex-col items-center gap-0.5 px-2 text-[11px]",
            isActive(pathname, href) ? "text-terracotta-deep" : "text-ink-soft",
          )}
        >
          <Icon className="size-5" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
