"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, ArrowRight, BookOpen, Loader2, Play, Timer, Trash2 } from "lucide-react";
import { archiveSyllabus, deleteSyllabus } from "@/app/dashboard/actions";

export function SyllabusCard({
  id,
  title,
  total,
  done,
  next,
  examLabel,
  examDateLabel,
}: {
  id: string;
  title: string;
  total: number;
  done: number;
  next: { title: string; minutes: number; href: string } | null;
  examLabel: string | null;
  examDateLabel: string | null;
}) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  const [managing, setManaging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<{ error?: string }>) {
    setBusy(true);
    setError(null);
    const result = await action();
    if (result.error) {
      setError(result.error);
      setBusy(false);
    }
    // En cas de succès, la carte disparaît de la liste (la page se met à jour toute seule).
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/dashboard/cours/${id}`} className="group flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-fixed text-primary">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-lg font-semibold group-hover:text-primary">{title}</span>
            <span className="text-xs text-on-surface-variant">{total} tâches planifiées</span>
          </div>
        </Link>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-tertiary-fixed px-2.5 py-0.5 text-[11px] font-bold text-on-tertiary-fixed">
            Actif
          </span>
          {examLabel && (
            <span className="rounded-full bg-secondary-fixed px-2.5 py-0.5 text-[11px] font-bold text-on-secondary-fixed-variant">
              {examLabel}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-on-surface-variant">Progression</span>
          <span>
            {done} / {total} tâches ({pct}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
          <div className="h-full rounded-full bg-tertiary transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {next ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container-low p-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
              <Play className="h-4 w-4" fill="currentColor" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-semibold text-on-surface-variant">Prochaine étape</span>
              <span className="truncate text-sm font-semibold">{next.title}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="flex items-center gap-1 rounded-full bg-surface-container-highest px-2.5 py-1 text-[11px] font-bold text-on-surface-variant">
              <Timer className="h-3.5 w-3.5" />
              {next.minutes} min
            </span>
            <Link
              href={next.href}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-on-primary shadow-sm transition-transform active:scale-95"
            >
              Lancer <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl bg-tertiary-fixed px-3 py-2.5 text-sm font-semibold text-on-tertiary-fixed">
          Toutes les tâches sont terminées. Bravo ! 🎉
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-4">
          <Link href={`/dashboard/cours/${id}`} className="text-xs font-bold text-primary">
            Voir les sections
          </Link>
          <button
            onClick={() => {
              setManaging((m) => !m);
              setConfirmDelete(false);
            }}
            aria-expanded={managing}
            className="text-xs font-bold text-on-surface-variant hover:text-on-surface"
          >
            {managing ? "Fermer" : "Gérer"}
          </button>
        </div>
        {examDateLabel && <span className="text-xs font-semibold text-on-surface-variant">Examen : {examDateLabel}</span>}
      </div>

      {managing && (
        <div className="flex flex-col gap-2 border-t border-outline-variant/40 pt-3">
          {error && (
            <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <button
            onClick={() => run(() => archiveSyllabus(id))}
            disabled={busy}
            className="flex h-10 items-center justify-center gap-2 rounded-xl bg-surface-container text-sm font-semibold disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
            Archiver (libère ton slot)
          </button>
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              disabled={busy}
              className="flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Supprimer
            </button>
          ) : (
            <button
              onClick={() => run(() => deleteSyllabus(id))}
              disabled={busy}
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-destructive text-sm font-semibold text-white disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              Confirmer la suppression définitive
            </button>
          )}
        </div>
      )}
    </div>
  );
}
