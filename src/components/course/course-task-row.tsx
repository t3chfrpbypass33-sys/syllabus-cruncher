"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, FileText, Loader2, Sparkles, Timer } from "lucide-react";
import { setTaskStatus } from "@/app/dashboard/actions";
import { formatShortDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Task = {
  id: string;
  title: string;
  scheduled_date: string;
  duration_min: number;
  status: "todo" | "completed";
  kind: "read" | "summary" | "review" | null;
};

const labels = { read: "Lecture", summary: "Fiche", review: "Révision" } as const;

export function CourseTaskRow({ task }: { task: Task }) {
  const router = useRouter();
  const [done, setDone] = useState(task.status === "completed");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const Icon = task.kind === "read" ? BookOpen : task.kind === "summary" ? FileText : Sparkles;

  async function toggle() {
    const nextDone = !done;
    setDone(nextDone);
    setBusy(true);
    setError(null);
    const result = await setTaskStatus(task.id, nextDone);
    if (result.error) {
      setDone(!nextDone);
      setError(result.error);
    } else {
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <div className="rounded-2xl bg-surface-container-low p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={done}
          aria-label={done ? "Marquer comme à faire" : "Marquer comme terminée"}
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-60",
            done ? "bg-tertiary text-white" : "bg-surface-container-highest text-transparent"
          )}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Check className="h-4 w-4" />}
        </button>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface text-primary">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={cn("truncate text-sm font-semibold", done && "line-through opacity-50")}>{task.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-on-surface-variant">
            <span>{task.kind ? labels[task.kind] : "Tâche"}</span>
            <span>·</span>
            <span>{formatShortDate(task.scheduled_date)}</span>
            <span className="inline-flex items-center gap-1"><Timer className="h-3 w-3" />{task.duration_min} min</span>
          </p>
        </div>
        {task.kind === "read" && (
          <Link href={`/dashboard/session/${task.id}`} className="shrink-0 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-primary shadow-sm">
            Lire
          </Link>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}
