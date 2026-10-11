"use client";

import { useState } from "react";
import { ArchiveRestore, Loader2, Trash2 } from "lucide-react";
import { deleteSyllabus, restoreSyllabus } from "@/app/dashboard/actions";

export function ArchivedCard({
  id,
  title,
  total,
  done,
}: {
  id: string;
  title: string;
  total: number;
  done: number;
}) {
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<{ error?: string }>) {
    setBusy(true);
    setError(null);
    const result = await action();
    if (result.error) {
      setError(result.error);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-surface-container-low p-4 ring-1 ring-outline-variant/30 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-heading text-lg font-semibold">{title}</p>
          <p className="text-xs text-on-surface-variant">
            {done} / {total} tâches terminées
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-surface-container-highest px-2.5 py-0.5 text-[11px] font-bold text-on-surface-variant">
          Archivé
        </span>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => run(() => restoreSyllabus(id))}
          disabled={busy}
          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArchiveRestore className="h-4 w-4" />}
          Réactiver
        </button>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            disabled={busy}
            aria-label="Supprimer ce cours"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-destructive hover:bg-error-container"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => run(() => deleteSyllabus(id))}
            disabled={busy}
            className="flex h-10 items-center justify-center rounded-xl bg-destructive px-3 text-xs font-bold text-white disabled:opacity-60"
          >
            Confirmer
          </button>
        )}
      </div>
    </div>
  );
}