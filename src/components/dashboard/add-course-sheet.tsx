"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { Camera, ChevronRight, ClipboardPaste, FileText, X, type LucideIcon } from "lucide-react";

type Option = { icon: LucideIcon; title: string; caption: string; tone: string; href?: string };

const OPTIONS: Option[] = [
  {
    icon: ClipboardPaste,
    title: "Coller du texte",
    caption: "Syllabus ou cours copié-collé",
    tone: "bg-primary-fixed text-primary",
    href: "/dashboard/import",
  },
  {
    icon: FileText,
    title: "PDF",
    caption: "Importer un fichier",
    tone: "bg-secondary-fixed text-secondary",
    href: "/dashboard/import?mode=pdf",
  },
  {
    icon: Camera,
    title: "Photo",
    caption: "Prendre ou ajouter une image",
    tone: "bg-tertiary-fixed text-tertiary",
    href: "/dashboard/import?mode=photo", // Retire le badge Bientôt !
  },
];

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AddCourseSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;

    panel?.querySelector<HTMLElement>("a[href]")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-70 flex items-end justify-center md:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-course-title"
    >
      <button
        aria-label="Fermer"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-on-surface/40 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in"
      />
      <div
        ref={panelRef}
        className="relative w-full max-w-md rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl motion-safe:animate-in motion-safe:slide-in-from-bottom motion-safe:duration-300 md:rounded-3xl"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-outline-variant md:hidden" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="add-course-title" className="font-heading text-2xl font-bold tracking-tight">
              Ajoute un cours
            </h2>
            <p className="text-sm text-on-surface-variant">On en fait ton plan de révision.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:bg-surface-container-high"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="mt-4 flex flex-col gap-3">
          {OPTIONS.map((o) => {
            const Icon = o.icon;
            const inner = (
              <>
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${o.tone}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col text-left">
                  <span className="font-heading text-base font-semibold">{o.title}</span>
                  <span className="text-xs text-on-surface-variant">{o.caption}</span>
                </span>
                {o.href ? (
                  <ChevronRight className="h-5 w-5 shrink-0 text-on-surface-variant" />
                ) : (
                  <span className="shrink-0 rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-bold text-on-surface-variant">
                    Bientôt
                  </span>
                )}
              </>
            );
            return (
              <li key={o.title}>
                {o.href ? (
                  <Link
                    href={o.href}
                    onClick={onClose}
                    className="flex items-center gap-4 rounded-2xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 transition-transform active:scale-[0.99]"
                  >
                    {inner}
                  </Link>
                ) : (
                  <div
                    aria-disabled
                    className="flex items-center gap-4 rounded-2xl bg-surface-container-lowest/60 p-4 opacity-70 ring-1 ring-outline-variant/20"
                  >
                    {inner}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
