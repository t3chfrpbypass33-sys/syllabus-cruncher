"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Crown, Loader2, LogOut, Plus, Settings, Zap, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { ADD_HREF, NAV_ITEMS, isActive } from "./nav";

const titles: Record<string, string> = {
  "/dashboard": "Accueil",
  "/dashboard/cours": "Mes cours",
  "/dashboard/planning": "Planning",
  "/dashboard/progres": "Progrès",
  "/dashboard/import": "Ajouter un cours",
  "/dashboard/offres": "Offres",
  "/dashboard/settings": "Paramètres",
  "/dashboard/admin": "Administration",
};

export function AppHeader({
  initial,
  name,
  email,
  subtitle,
  plan,
  isAdmin = false,
}: {
  initial: string;
  name: string;
  email: string;
  subtitle: string;
  plan: PlanId;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const title = titles[pathname] ?? "";

  const subscribed = plan !== "free";
  const chip = subscribed
    ? {
        label: plan === "premium" ? "Premium" : "Pro",
        dot: "bg-tertiary",
        text: "text-tertiary",
        href: "/dashboard/settings",
      }
    : { label: "Passer Pro", dot: "bg-secondary-container", text: "text-secondary", href: "/dashboard/offres" };

  async function signOut() {
    setLeaving(true);
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="fixed top-0 z-50 w-full bg-surface/85 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-3 md:px-6">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
            <Zap className="h-4 w-4" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-lg font-semibold leading-none tracking-tight text-primary">
              Syllabus Cruncher
            </span>
            <span className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wider text-on-surface-variant lg:hidden">
              {title}
            </span>
          </div>
        </Link>

        {/* Navigation ordinateur */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-1 rounded-xl bg-surface-container-low p-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors",
                  active
                    ? "bg-primary-container text-on-primary"
                    : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={ADD_HREF}
            className="hidden h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-on-primary shadow-sm transition-opacity hover:opacity-95 lg:flex"
          >
            <Plus className="h-4 w-4" />
            Ajouter un cours
          </Link>

          <Link
            href={chip.href}
            className={cn(
              "hidden items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors sm:flex",
              subscribed
                ? "bg-tertiary-fixed/40 hover:bg-tertiary-fixed/70"
                : "bg-secondary-container/15 hover:bg-secondary-container/25"
            )}
          >
            {plan === "premium" ? (
              <Crown className="h-3.5 w-3.5 text-tertiary" />
            ) : (
              <span className={cn("h-2 w-2 rounded-full", chip.dot, !subscribed && "animate-pulse")} />
            )}
            <span className={cn("text-[10px] font-bold uppercase tracking-wider", chip.text)}>{chip.label}</span>
          </Link>

          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Menu du compte"
              aria-expanded={menuOpen}
              className="flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-surface-container active:scale-95 lg:pr-3"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-on-primary ring-2 ring-primary-container/20">
                {initial}
              </span>
              <span className="hidden flex-col text-left leading-tight lg:flex">
                <span className="max-w-32 truncate text-xs font-semibold">{name}</span>
                {subtitle && (
                  <span className="max-w-32 truncate text-[11px] text-on-surface-variant">{subtitle}</span>
                )}
              </span>
            </button>

            {menuOpen && (
              <>
                <button
                  aria-label="Fermer le menu"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-40 cursor-default"
                />
                <div className="absolute right-0 top-12 z-50 w-60 rounded-2xl bg-surface-container-lowest p-2 shadow-xl ring-1 ring-outline-variant/40">
                  <div className="border-b border-outline-variant/40 px-3 pb-2 pt-1">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="truncate text-xs text-on-surface-variant">{email}</p>
                  </div>

                  <Link
                    href="/dashboard/settings"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-surface-container"
                  >
                    <Settings className="h-4 w-4" />
                    Paramètres
                  </Link>

                  {isAdmin && (
                    <Link
                      href="/dashboard/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-amber-600 hover:bg-amber-500/10"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Administration
                    </Link>
                  )}

                  {!subscribed && (
                    <Link
                      href="/dashboard/offres"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-surface-container"
                    >
                      <Crown className="h-4 w-4 text-secondary" />
                      Offres &amp; Premium
                    </Link>
                  )}

                  <button
                    onClick={signOut}
                    disabled={leaving}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold hover:bg-surface-container disabled:opacity-60"
                  >
                    {leaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
                    Se déconnecter
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
