"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileUp, House, ListChecks, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Accueil", icon: House, exact: true },
  { href: "/dashboard/import", label: "Importer", icon: FileUp, highlight: true },
  { href: "/dashboard/planning", label: "Planning", icon: ListChecks },
  { href: "/dashboard/offres", label: "Offres", icon: Sparkles },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 z-50 w-full bg-surface/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(19,27,46,0.05)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-1">
        {items.map(({ href, label, icon: Icon, exact, highlight }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 min-w-16 flex-col items-center justify-center transition-colors",
                active ? "font-bold text-primary" : "text-on-surface-variant hover:text-on-surface"
              )}
            >
              {highlight ? (
                <span className="-mt-1 mb-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_4px_12px_rgba(25,53,208,0.25)]">
                  <Icon className="h-5 w-5" />
                </span>
              ) : (
                <Icon className="h-6 w-6" />
              )}
              <span className="mt-0.5 text-[10px] font-bold tracking-wider">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}