"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CalendarDays, Check, Copy, Flame, Moon, Pause, Play, Sun, Sunrise, X } from "lucide-react";
import { UpgradeModal } from "@/components/upgrade-modal";
import {
  exam,
  planningCourses,
  planningSessions,
  stats,
  type PlanSession,
} from "@/lib/mock-data";
import type { PaidPlanId, PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { Zap, Calendar, CheckCircle, Clock, Plus, Trash2 } from 'lucide-react';

const WEEKDAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const WEEKDAYS_LONG = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const kindLabel: Record<PlanSession["kind"], string> = {
  reading: "Lecture",
  summary: "Fiche",
  active: "Révision active",
};

const slots = {
  morning: { label: "Matin", icon: Sunrise },
  afternoon: { label: "Après-midi", icon: Sun },
  evening: { label: "Soir", icon: Moon },
} as const;
type SlotKey = keyof typeof slots;

type ActiveSession = { taskId: string; total: number; secondsLeft: number; running: boolean };

const pad = (n: number) => n.toString().padStart(2, "0");

function addMinutes(start: string, min: number) {
  const [h, m] = start.split(":").map(Number);
  const t = h * 60 + m + min;
  return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`;
}

function slotOf(start: string): SlotKey {
  const h = Number(start.slice(0, 2));
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening";
}

function fmtDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${min} min`;
  return m ? `${h}h${pad(m)}` : `${h}h`;
}

const fmtClock = (s: number) => `${Math.floor(s / 60)}:${pad(s % 60)}`;

/* Les dates dépendent du jour courant : on n'affiche qu'après le montage,
   pour éviter tout écart entre le HTML du serveur et celui du navigateur. */
export function PlanningView({ currentPlanId }: { currentPlanId: PlanId }) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  return mounted ? <PlanningContent currentPlanId={currentPlanId} /> : <PlanningSkeleton />;
}

function PlanningSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-hidden>
      <div className="h-8 w-40 rounded-lg bg-surface-container" />
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-20 w-12 rounded-xl bg-surface-container" />
        ))}
      </div>
      <div className="h-16 rounded-xl bg-surface-container" />
      <div className="h-24 rounded-xl bg-surface-container" />
    </div>
  );
}

function PlanningContent({ currentPlanId }: { currentPlanId: PlanId }) {
  const isPro = currentPlanId !== "free";
  const isPremium = currentPlanId === "premium";

  const [today] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const days = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const offset = i - 2;
        const date = new Date(today);
        date.setDate(today.getDate() + offset);
        return { offset, date };
      }),
    [today]
  );

  const [selected, setSelected] = useState(0);
  const [course, setCourse] = useState("all");
  const [doneIds, setDoneIds] = useState<Set<string>>(
    () => new Set(planningSessions.filter((s) => s.done).map((s) => s.id))
  );
  const [active, setActive] = useState<ActiveSession | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [upgradePlan, setUpgradePlan] = useState<PaidPlanId>("pro");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  // Compte à rebours Pomodoro
  useEffect(() => {
    if (!active?.running) return;
    const id = setInterval(() => {
      setActive((prev) => {
        if (!prev) return prev;
        if (prev.secondsLeft <= 1) return { ...prev, secondsLeft: 0, running: false };
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [active?.running, active?.taskId]);

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }

  function askUpgrade(planId: PaidPlanId) {
    setUpgradePlan(planId);
    setUpgradeOpen(true);
  }

  function toggleDone(id: string) {
    const wasDone = doneIds.has(id);
    setDoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (!wasDone) showToast("Bravo ! Micro-session validée");
  }

  function startPomodoro(task: PlanSession) {
    if (!isPremium) {
      showToast("Le mode Focus arrive avec le plan Premium");
      return;
    }
    const total = task.minutes * 60;
    setActive({ taskId: task.id, total, secondsLeft: total, running: true });
  }

  // Données du jour sélectionné
  const selectedDate = days.find((d) => d.offset === selected)!.date;
  const longLabel = `${WEEKDAYS_LONG[selectedDate.getDay()]} ${selectedDate.getDate()} ${MONTHS[
    selectedDate.getMonth()
  ].toLowerCase()}`;
  const heading = selected === 0 ? "Aujourd'hui" : longLabel;

  const daySessions = planningSessions
    .filter((s) => s.dayOffset === selected && (course === "all" || s.course === course))
    .sort((a, b) => a.start.localeCompare(b.start));
  const total = daySessions.length;
  const doneCount = daySessions.filter((s) => doneIds.has(s.id)).length;
  const totalMin = daySessions.reduce((sum, s) => sum + s.minutes, 0);
  const doneMin = daySessions.filter((s) => doneIds.has(s.id)).reduce((sum, s) => sum + s.minutes, 0);
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  const featuredId = selected === 0 ? daySessions.find((s) => !doneIds.has(s.id))?.id : undefined;

  const groups = (["morning", "afternoon", "evening"] as const)
    .map((key) => ({ key, items: daySessions.filter((s) => slotOf(s.start) === key) }))
    .filter((g) => g.items.length > 0);

  function dotClass(offset: number) {
    const items = planningSessions.filter((s) => s.dayOffset === offset);
    if (items.length && items.every((s) => doneIds.has(s.id))) return "bg-tertiary-fixed-dim";
    if (offset <= 0 && items.length) return "bg-secondary-fixed-dim";
    return "bg-outline-variant";
  }

  async function copyPlan() {
    if (!total) {
      showToast("Aucune session à copier ce jour-là");
      return;
    }
    const lines = daySessions.map(
      (s) => `- ${s.start} [${s.minutes} min] ${s.title}${doneIds.has(s.id) ? " (Fait)" : ""}`
    );
    try {
      await navigator.clipboard.writeText(`Planning ${longLabel} :\n${lines.join("\n")}`);
      showToast("Planning copié !");
    } catch {
      showToast("Impossible de copier. Réessaie.");
    }
  }

  function exportCalendar() {
    if (!isPro) askUpgrade("pro");
    else showToast("Export calendrier (.ics) bientôt disponible");
  }

  const activeTask = active ? planningSessions.find((s) => s.id === active.taskId) : undefined;
  const finished = active ? active.secondsLeft === 0 : false;

  return (
    <div className="flex flex-col gap-4">
      {/* Mois + série */}
      <div className="flex items-center justify-between">
        <span className="font-heading text-lg font-semibold">
          {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}
        </span>
        <span className="flex items-center gap-1.5 rounded-full bg-primary-fixed px-2.5 py-1 text-[10px] font-bold text-on-primary-fixed">
          <Flame className="h-3.5 w-3.5" fill="currentColor" />
          {stats.streakDays} jours consécutifs
        </span>
      </div>

      {/* Bandeau des jours */}
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {days.map(({ offset, date }) => {
          const isSel = offset === selected;
          return (
            <button
              key={offset}
              onClick={() => setSelected(offset)}
              aria-pressed={isSel}
              className={cn(
                "flex min-w-12.5 shrink-0 flex-col items-center justify-center rounded-xl py-2.5 transition-all",
                isSel
                  ? "bg-primary text-on-primary shadow-md"
                  : "bg-surface-container-low text-on-surface-variant"
              )}
            >
              <span className={cn("text-[10px] font-bold", isSel && "text-primary-fixed")}>
                {WEEKDAYS[date.getDay()]}
              </span>
              <span className="mt-0.5 font-heading text-lg font-semibold">{date.getDate()}</span>
              <span
                className={cn("mt-1 h-1.5 w-1.5 rounded-full", isSel ? "bg-white/70" : dotClass(offset))}
              />
            </button>
          );
        })}
      </div>

      {/* Résumé du jour */}
      <div className="flex items-center gap-3 rounded-xl bg-surface-container-high p-3 shadow-sm">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container">
          <Zap className="h-5 w-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-bold">
            {heading} : {total} session{total > 1 ? "s" : ""} prévue{total > 1 ? "s" : ""}
          </span>
          <span className="text-xs text-on-surface-variant">
            {fmtDuration(totalMin)} au total • {doneCount} terminée{doneCount > 1 ? "s" : ""}
          </span>
        </div>
        <span className="font-heading text-lg font-semibold text-primary">{pct}%</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={exportCalendar}
          className="flex flex-1 items-center justify-between rounded-xl bg-surface-container px-3 py-2.5 shadow-sm transition-transform active:scale-[0.98]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <CalendarDays className="h-5 w-5 shrink-0 text-primary" />
            <span className="truncate text-xs font-bold">Vers Calendar</span>
          </span>
          {!isPro && (
            <span className="rounded bg-primary-container px-1.5 py-0.5 text-[10px] font-bold uppercase text-on-primary-container">
              Pro
            </span>
          )}
        </button>
        <button
          onClick={copyPlan}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-container-lowest px-3 py-2.5 shadow-sm transition-transform active:scale-[0.98]"
        >
          <Copy className="h-5 w-5 text-on-surface-variant" />
          <span className="truncate text-xs font-semibold">Copier le plan</span>
        </button>
      </div>

      {/* Filtre par cours */}
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {["all", ...planningCourses].map((c) => (
          <button
            key={c}
            onClick={() => setCourse(c)}
            aria-pressed={course === c}
            className={cn(
              "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              course === c
                ? "bg-primary text-on-primary shadow-sm"
                : "bg-surface-container-low text-on-surface-variant"
            )}
          >
            {c === "all" ? "Tous les cours" : c}
          </button>
        ))}
      </div>

      {/* Session Pomodoro (uniquement quand elle est lancée) */}
      {active && activeTask && (
        <div className="flex flex-col gap-3 rounded-2xl bg-inverse-surface p-3.5 text-inverse-on-surface shadow-lg">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2.5 w-2.5 rounded-full bg-secondary-container",
                active.running && "animate-pulse"
              )}
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-secondary-fixed">
              {finished ? "Session terminée" : active.running ? "Session Pomodoro active" : "En pause"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="max-w-50 truncate text-xs text-outline-variant">{activeTask.title}</span>
              <div className="mt-0.5 flex items-baseline gap-1">
                <span className="font-heading text-4xl font-bold tabular-nums tracking-tight">
                  {fmtClock(active.secondsLeft)}
                </span>
                <span className="text-[10px] font-bold text-outline-variant">
                  / {fmtClock(active.total)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!finished && (
                <button
                  onClick={() => setActive((a) => (a ? { ...a, running: !a.running } : a))}
                  aria-label={active.running ? "Mettre en pause" : "Reprendre"}
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-container text-on-primary-container shadow-md transition-transform active:scale-90"
                >
                  {active.running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                </button>
              )}
              <button
                onClick={() => setActive(null)}
                aria-label="Arrêter la session"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-inverse-on-surface/10 transition-transform active:scale-90"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-inverse-on-surface/15">
            <div
              className="h-full rounded-full bg-secondary-container transition-all"
              style={{ width: `${(active.secondsLeft / active.total) * 100}%` }}
            />
          </div>
          {finished && (
            <button
              onClick={() => {
                if (!doneIds.has(active.taskId)) toggleDone(active.taskId);
                setActive(null);
              }}
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-secondary-container text-sm font-semibold text-on-secondary transition-transform active:scale-[0.98]"
            >
              <Check className="h-4 w-4" strokeWidth={3} />
              Marquer la tâche comme terminée
            </button>
          )}
        </div>
      )}

      {/* Sessions du jour */}
      {groups.length === 0 ? (
        <p className="rounded-xl bg-surface-container-low p-6 text-center text-sm text-on-surface-variant">
          Rien de prévu pour ce jour. Profites-en pour souffler 🙂
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map(({ key, items }) => {
            const { label, icon: Icon } = slots[key];
            const last = items[items.length - 1];
            const doneN = items.filter((s) => doneIds.has(s.id)).length;
            const hasFeatured = items.some((s) => s.id === featuredId);
            return (
              <div key={key} className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    <Icon className="h-4 w-4" />
                    {label} • {items[0].start} - {addMinutes(last.start, last.minutes)}
                  </span>
                  {hasFeatured ? (
                    <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed">
                      Prochaine
                    </span>
                  ) : (
                    <span
                      className={cn(
                        "text-[10px] font-bold",
                        doneN === items.length ? "text-tertiary" : "text-on-surface-variant"
                      )}
                    >
                      {doneN}/{items.length} terminé{doneN > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                {items.map((s) => (
                  <SessionRow
                    key={s.id}
                    s={s}
                    done={doneIds.has(s.id)}
                    featured={s.id === featuredId}
                    locked={!isPremium}
                    onToggle={() => toggleDone(s.id)}
                    onPomodoro={() => startPomodoro(s)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Bilan journalier */}
      <div className="flex flex-col gap-3 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="font-heading text-lg font-semibold">Bilan journalier</span>
          <span className="text-xs font-bold text-primary">
            {doneCount}/{total} accomplie{doneCount > 1 ? "s" : ""}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col rounded-xl bg-surface-container-low p-3">
            <span className="text-xs text-on-surface-variant">Temps de révision</span>
            <span className="mt-1 font-heading text-lg font-bold">{fmtDuration(doneMin)}</span>
            <span className="mt-0.5 text-[10px] font-bold text-tertiary">
              Sur {fmtDuration(totalMin)} prévu
            </span>
          </div>
          <div className="flex flex-col rounded-xl bg-surface-container-low p-3">
            <span className="text-xs text-on-surface-variant">Prochain partiel</span>
            <span className="mt-1 font-heading text-lg font-bold">J-{exam.daysLeft}</span>
            <span className="mt-0.5 truncate text-[10px] font-bold text-secondary">
              {exam.title.replace("Partiel ", "")}
            </span>
          </div>
        </div>
      </div>

      {/* Toast */}
      <div
        role="status"
        className={cn(
          "fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-inverse-surface px-4 py-2.5 text-xs font-semibold text-inverse-on-surface shadow-xl transition-all duration-300",
          toast ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      >
        <Check className="h-4 w-4 text-tertiary-fixed-dim" />
        <span>{toast}</span>
      </div>

      <UpgradeModal planId={upgradePlan} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}

function SessionRow({
  s,
  done,
  featured,
  locked,
  onToggle,
  onPomodoro,
}: {
  s: PlanSession;
  done: boolean;
  featured: boolean;
  locked: boolean;
  onToggle: () => void;
  onPomodoro: () => void;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-xl p-3.5 shadow-sm transition-all",
        done
          ? "bg-surface-container-low opacity-80"
          : featured
            ? "bg-surface-container-lowest shadow-md"
            : "bg-surface-container"
      )}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={onToggle}
          aria-pressed={done}
          aria-label={done ? "Marquer comme à faire" : "Marquer comme terminée"}
          className={cn(
            "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors",
            done
              ? "bg-tertiary-container text-white"
              : "bg-surface-container-highest text-transparent hover:text-on-surface-variant"
          )}
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </button>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            {done ? (
              <span className="rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] font-bold text-on-tertiary-fixed">
                Terminé ✓
              </span>
            ) : (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-bold",
                  featured
                    ? "bg-secondary-fixed text-on-secondary-fixed-variant"
                    : "bg-primary-fixed text-on-primary-fixed"
                )}
              >
                {kindLabel[s.kind]}
              </span>
            )}
            <span className="text-[10px] font-bold text-on-surface-variant">
              ⏱️ {s.minutes} min · {s.start}
            </span>
          </div>
          <span
            className={cn(
              done
                ? "text-sm text-on-surface-variant line-through"
                : featured
                  ? "text-base font-bold"
                  : "text-sm font-semibold"
            )}
          >
            {s.title}
          </span>
          <span className="mt-0.5 text-xs text-on-surface-variant">
            {s.course} • {s.detail}
          </span>
        </div>
      </div>
      {featured && !done && (
        <button
          onClick={onPomodoro}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-sm transition-transform active:scale-[0.98]"
        >
          <Play className="h-4 w-4" />
          Lancer Pomodoro ({s.minutes} min)
          {locked && (
            <span className="rounded bg-secondary-container px-1 py-0.5 text-[9px] font-bold text-on-secondary">
              BIENTÔT
            </span>
          )}
        </button>
      )}
    </div>
  );
}