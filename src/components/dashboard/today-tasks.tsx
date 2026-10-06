"use client";

import { useState } from "react";
import { Check, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Task } from "@/lib/mock-data";

export function TodayTasks({ tasks }: { tasks: Task[] }) {
  const [done, setDone] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const remaining = tasks.length - done.size;

  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-semibold">À faire aujourd&apos;hui</h2>
        <span className="text-[10px] font-bold tracking-wider text-primary">
          {remaining} restante{remaining > 1 ? "s" : ""}
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {tasks.map((t) => {
          const isDone = done.has(t.id);
          return (
            <li
              key={t.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-lowest p-3 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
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
                <div className="flex min-w-0 flex-col">
                  <span
                    className={cn(
                      "truncate text-sm font-semibold transition-opacity",
                      isDone && "line-through opacity-50"
                    )}
                  >
                    {t.title}
                  </span>
                  <div className="mt-0.5 flex items-center gap-2 text-[10px] font-bold tracking-wider">
                    <span className="text-on-surface-variant">⏱️ {t.minutes} min</span>
                    <span className={t.urgent ? "text-secondary" : "text-on-surface-variant"}>
                      {t.when}
                    </span>
                  </div>
                </div>
              </div>
              <button
                aria-label="Démarrer cette tâche"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant"
              >
                <Play className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}