"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogOut, Settings, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";


const titles: Record<string, string> = {
  "/dashboard": "Accueil",
  "/dashboard/import": "Importer",
  "/dashboard/planning": "Planning",
  "/dashboard/offres": "Offres",
  "/dashboard/settings": "Paramètres",
};


export function AppHeader({
  initial,
  name,
  email,
}: {
  initial: string;
  name: string;
  email: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const title = titles[pathname] ?? "";

  async function signOut() {
    setLeaving(true);
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="fixed top-0 z-50 w-full bg-surface/85 shadow-[0_1px_8px_rgba(0,0,0,0.03)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-md items-center justify-between px-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
            <Zap className="h-4 w-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-lg font-semibold leading-none tracking-tight text-primary">
              Syllabus Cruncher
            </span>
            <span className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              {title}
            </span>
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Menu du compte"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-on-primary">
              {initial}
            </span>
          </button>

          {menuOpen && (
            <>
              <button
                aria-label="Fermer le menu"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-40 cursor-default"
              />
              <div className="absolute right-0 top-12 z-50 w-56 rounded-xl bg-surface-container-lowest p-2 shadow-xl ring-1 ring-outline-variant/40">
                <div className="border-b border-outline-variant/40 px-3 pb-2 pt-1">
                  <p className="truncate text-sm font-semibold">{name}</p>
                  <p className="truncate text-xs text-on-surface-variant">{email}</p>
                </div>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setMenuOpen(false)}
                  className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container"
                >
                  <Settings className="h-4 w-4" />
                  Paramètres
                </Link>
                <button
                  onClick={signOut}
                  disabled={leaving}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-60"
                >
                  {leaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                  Se déconnecter
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}