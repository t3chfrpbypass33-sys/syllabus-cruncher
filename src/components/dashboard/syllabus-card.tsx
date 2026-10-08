"use client";

import { useState } from "react";
import { Archive, BookOpen, CirclePlay, Loader2, Trash2 } from "lucide-react";
import { archiveSyllabus, deleteSyllabus } from "@/app/dashboard/actions";

export function SyllabusCard({
  id,
  title,
  total,
  done,
  next,
  examLabel,
}: {
  id: string;
  title: string;
  total: number;
  done: number;
  next: { title: string; minutes: number } | null;
  examLabel: string | null;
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
    <div className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-primary">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-lg font-semibold">{title}</span>
            <span className="text-xs text-on-surface-variant">{total} tâches planifiées</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-tertiary-fixed">
            Actif
          </span>
          {examLabel && (
            <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed-variant">
              {examLabel}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between text-[11px] font-bold tracking-wider">
          <span className="text-on-surface-variant">Progression</span>
          <span className="font-semibold">
            {done} / {total} tâches ({pct}%)
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
          <div className="h-full rounded-full bg-tertiary transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {next ? (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low p-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <CirclePlay className="h-5 w-5 shrink-0 text-primary" />
            <div className="flex min-w-0 flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Prochaine étape
              </span>
              <span className="truncate text-xs font-semibold">{next.title}</span>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-surface-container-highest px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-surface-variant">
            ⏱️ {next.minutes} min
          </span>
        </div>
      ) : (
        <p className="rounded-lg bg-tertiary-fixed px-3 py-2 text-xs font-semibold text-on-tertiary-fixed">
          Toutes les tâches sont terminées. Bravo ! 🎉
        </p>
      )}

      <button
        onClick={() => {
          setManaging((m) => !m);
          setConfirmDelete(false);
        }}
        className="self-start text-[11px] font-bold tracking-wider text-primary"
      >
        {managing ? "Fermer" : "Gérer"}
      </button>

      {managing && (
        <div className="flex flex-col gap-2 border-t border-outline-variant/40 pt-2">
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