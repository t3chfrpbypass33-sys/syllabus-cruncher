"use client";

import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";

const titles: Record<string, string> = {
  "/dashboard": "Accueil",
  "/dashboard/import": "Importer",
  "/dashboard/planning": "Planning",
  "/dashboard/offres": "Offres",
};

export function AppHeader({ initial }: { initial: string }) {
  const pathname = usePathname();
  const title = titles[pathname] ?? "";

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
        <button
          aria-label="Profil"
          className="flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-95"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-on-primary">
            {initial}
          </span>
        </button>
      </div>
    </header>
  );
}