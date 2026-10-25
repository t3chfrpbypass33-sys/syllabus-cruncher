"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Check, FileText, HelpCircle, RotateCcw } from "lucide-react";
import { setTaskStatus } from "@/app/dashboard/actions";
import { cn } from "@/lib/utils";

export type TodayTask = {
  id: string;
  title: string;
  minutes: number;
  label: string;
  late: boolean;
  done: boolean;
  kind: "read" | "summary" | "review" | null;
  syllabusId?: string;
  sectionId?: string | null;
};

export function TodayTasks({ tasks }: { tasks: TodayTask[] }) {
  const [done, setDone] = useState<Set<string>>(
    () => new Set(tasks.filter((t) => t.done).map((t) => t.id))
  );
  const [error, setError] = useState<string | null>(null);

  async function toggle(id: string) {
    const next = !done.has(id);
    const apply = (value: boolean) =>
      setDone((prev) => {
        const copy = new Set(prev);
        if (value) copy.add(id);
        else copy.delete(id);
        return copy;
      });

    apply(next);
    setError(null);
    const result = await setTaskStatus(id, next);
    if (result.error) {
      apply(!next); // on annule l'affichage si l'enregistrement échoue
      setError(result.error);
    }
  }

  const remaining = tasks.filter((t) => !done.has(t.id)).length;

  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold">À faire aujourd&apos;hui</h2>
        <span className="text-[11px] font-bold tracking-wider text-primary">
          {remaining} restante{remaining > 1 ? "s" : ""}
        </span>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {tasks.map((t) => {
          const isDone = done.has(t.id);
          return (
            <li
              key={t.id}
              className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-3 shadow-sm"
            >
              <button
                onClick={() => toggle(t.id)}
                aria-pressed={isDone}
                aria-label={isDone ? "Marquer comme à faire" : "Marquer comme terminée"}
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-all",
                  isDone
                    ? "bg-tertiary text-white"
                    : "bg-surface-container-high text-transparent hover:text-on-surface-variant"
                )}
              >
                <Check className="h-4 w-4" strokeWidth={3} />
              </button>
              <div className="flex min-w-0 flex-1 flex-col">
                <span
                  className={cn(
                    "text-sm font-semibold transition-opacity",
                    isDone && "line-through opacity-50"
                  )}
                >
                  {t.title}
                </span>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] font-bold tracking-wider">
                  <span className="text-on-surface-variant">⏱️ {t.minutes} min</span>
                  <span className={t.late ? "text-secondary" : "text-on-surface-variant"}>{t.label}</span>
                  {t.kind && (
                    <span className="rounded-md bg-surface-container px-1.5 py-0.2 text-[10px] text-on-surface-variant">
                      {t.kind === "read" ? "Lecture" : t.kind === "summary" ? "Fiche" : "Révision"}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions interactives par type de tâche */}
              {t.kind === "read" && (
                <Link
                  href={`/dashboard/session/${t.id}`}
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm active:scale-95",
                    isDone ? "bg-surface-container-high text-primary" : "bg-primary text-on-primary"
                  )}
                >
                  <BookOpen className="h-4 w-4" />
                  {isDone ? "Relire" : "Lire"}
                </Link>
              )}

              {t.kind === "summary" && (
                <Link
                  href={`/dashboard/session/${t.id}`}
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm active:scale-95",
                    isDone ? "bg-surface-container-high text-primary" : "bg-secondary text-on-secondary"
                  )}
                >
                  <FileText className="h-4 w-4" />
                  {isDone ? "Revoir fiche" : "Fiche"}
                </Link>
              )}

              {t.kind === "review" && (
                t.syllabusId && t.sectionId ? (
                  <Link
                    href={`/dashboard/cours/${t.syllabusId}?section=${t.sectionId}&quiz=1#section-${t.sectionId}`}
                    className={cn(
                      "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm active:scale-95",
                      isDone ? "bg-surface-container-high text-primary" : "bg-primary-fixed text-on-primary-fixed-variant"
                    )}
                  >
                    <HelpCircle className="h-4 w-4" />
                    {isDone ? "Refaire quiz" : "Quiz"}
                  </Link>
                ) : t.syllabusId ? (
                  <Link
                    href={`/dashboard/cours/${t.syllabusId}#sections`}
                    className={cn(
                      "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm active:scale-95",
                      isDone ? "bg-surface-container-high text-primary" : "bg-surface-container text-on-surface"
                    )}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Réviser
                  </Link>
                ) : null
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
