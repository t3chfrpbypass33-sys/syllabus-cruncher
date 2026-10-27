"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, TriangleAlert, Zap } from "lucide-react";
import Link from "next/link";
import { setTaskStatus } from "@/app/dashboard/actions";
import { FicheModalButton } from "@/components/course/fiche-modal";
import { QuizModalButton } from "@/components/course/quiz-modal";
import { UpgradeModal } from "@/components/upgrade-modal";
import { addDays, diffDays, formatMinutes } from "@/lib/dates";
import type { PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

export type PlanSyllabus = { id: string; title: string; examDate: string | null };
export type PlanTask = {
  id: string;
  syllabusId: string;
  sectionId?: string | null;
  title: string;
  date: string; // YYYY-MM-DD
  minutes: number;
  done: boolean;
  order: number;
  kind: "read" | "summary" | "review" | null;
};

const WEEKDAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const WEEKDAYS_LONG = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

function dateParts(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  return { weekday: d.getUTCDay(), day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
}

function longLabel(iso: string) {
  const p = dateParts(iso);
  return `${WEEKDAYS_LONG[p.weekday]} ${p.day} ${MONTHS[p.month].toLowerCase()}`;
}

function shortDate(iso: string) {
  const p = dateParts(iso);
  return `${p.day} ${MONTHS[p.month].slice(0, 3).toLowerCase()}.`;
}

/** "Lire (1/2) : Chapitre 1" → { kind: "Lecture", label: "Chapitre 1 (partie 1/2)" } */
function parseTitle(title: string): { kind: string | null; label: string } {
  const m = title.match(/^(Lire|Fiche|Révision active)(?: \((\d\/\d)\))? : (.*)$/);
  if (!m) return { kind: null, label: title };
  const kind = m[1] === "Lire" ? "Lecture" : m[1];
  return { kind, label: m[2] ? `${m[3]} (partie ${m[2]})` : m[3] };
}

export function PlanningView({
  today,
  syllabi,
  tasks,
  planId,
}: {
  today: string;
  syllabi: PlanSyllabus[];
  tasks: PlanTask[];
  planId: PlanId;
}) {
  const isPro = planId !== "free";

  const [selected, setSelected] = useState(today);
  const [anchor, setAnchor] = useState(() => addDays(today, -2));
  const [course, setCourse] = useState("all");
  const [done, setDone] = useState<Set<string>>(
    () => new Set(tasks.filter((t) => t.done).map((t) => t.id))
  );
  const [toast, setToast] = useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }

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
    const result = await setTaskStatus(id, next);
    if (result.error) {
      apply(!next);
      showToast(result.error);
      return;
    }
    if (next) showToast("Bravo ! Micro-session validée");
  }

  const courseTitle = new Map(syllabi.map((s) => [s.id, s.title]));
  const multi = syllabi.length > 1;
  const visibleTasks = tasks.filter((t) => course === "all" || t.syllabusId === course);
  const visibleSyllabi = syllabi.filter((s) => course === "all" || s.id === course);

  const bySyllabusThenOrder = (a: PlanTask, b: PlanTask) =>
    a.syllabusId.localeCompare(b.syllabusId) || a.order - b.order;

  const days = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));
  const dayTasks = visibleTasks.filter((t) => t.date === selected).sort(bySyllabusThenOrder);
  const overdue =
    selected === today
      ? visibleTasks
          .filter((t) => t.date < today && !done.has(t.id))
          .sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order)
      : [];
  const exams = visibleSyllabi.filter((s) => s.examDate === selected);

  const total = dayTasks.length;
  const doneCount = dayTasks.filter((t) => done.has(t.id)).length;
  const totalMin = dayTasks.reduce((sum, t) => sum + t.minutes, 0);
  const doneMin = dayTasks.filter((t) => done.has(t.id)).reduce((sum, t) => sum + t.minutes, 0);
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  const heading =
    selected === today
      ? "Aujourd'hui"
      : selected === addDays(today, 1)
        ? "Demain"
        : selected === addDays(today, -1)
          ? "Hier"
          : longLabel(selected);

  function dotClass(date: string) {
    if (visibleSyllabi.some((s) => s.examDate === date)) return "bg-secondary";
    const items = visibleTasks.filter((t) => t.date === date);
    if (items.length === 0) return "bg-transparent";
    if (items.every((t) => done.has(t.id))) return "bg-tertiary-fixed-dim";
    return date <= today ? "bg-secondary-fixed-dim" : "bg-outline-variant";
  }

  const nextExam = visibleSyllabi
    .filter((s) => s.examDate && diffDays(today, s.examDate) >= 0)
    .sort((a, b) => (a.examDate as string).localeCompare(b.examDate as string))[0];
  const globalPct = visibleTasks.length
    ? Math.round((visibleTasks.filter((t) => done.has(t.id)).length / visibleTasks.length) * 100)
    : 0;

  async function copyPlan() {
    if (total === 0) {
      showToast("Aucune session à copier ce jour-là");
      return;
    }
    const lines = dayTasks.map((t) => {
      const { label } = parseTitle(t.title);
      const where = multi ? ` (${courseTitle.get(t.syllabusId)})` : "";
      return `- [${t.minutes} min] ${label}${where}${done.has(t.id) ? " (Fait)" : ""}`;
    });
    try {
      await navigator.clipboard.writeText(`Planning ${longLabel(selected)} :\n${lines.join("\n")}`);
      showToast("Planning copié !");
    } catch {
      showToast("Impossible de copier. Réessaie.");
    }
  }

  function exportCalendar() {
    if (!isPro) {
      setUpgradeOpen(true);
      return;
    }
    const link = document.createElement("a");
    link.href = "/api/calendar";
    link.download = "syllabus-cruncher.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const monthTitle = `${MONTHS[dateParts(selected).month]} ${dateParts(selected).year}`;
  const windowHasToday = days.includes(today);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {/* Mois + navigation */}
      <div className="flex items-center justify-between">
        <span className="font-heading text-lg font-semibold">{monthTitle}</span>
        <div className="flex items-center gap-1">
          {(selected !== today || !windowHasToday) && (
            <button
              onClick={() => {
                setSelected(today);
                setAnchor(addDays(today, -2));
              }}
              className="mr-1 rounded-full bg-primary-fixed px-2.5 py-1 text-[11px] font-bold text-on-primary-fixed"
            >
              Aujourd&apos;hui
            </button>
          )}
          <button
            onClick={() => setAnchor((a) => addDays(a, -7))}
            aria-label="Semaine précédente"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => setAnchor((a) => addDays(a, 7))}
            aria-label="Semaine suivante"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-low active:scale-95"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Bandeau des jours */}
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((date) => {
          const isSel = date === selected;
          const p = dateParts(date);
          return (
            <button
              key={date}
              onClick={() => setSelected(date)}
              aria-pressed={isSel}
              aria-label={longLabel(date)}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl py-2 transition-all",
                isSel
                  ? "bg-primary text-on-primary shadow-md"
                  : date === today
                    ? "bg-primary-fixed text-on-primary-fixed"
                    : "bg-surface-container-low text-on-surface-variant"
              )}
            >
              <span className="text-[10px] font-bold">{WEEKDAYS[p.weekday]}</span>
              <span className="mt-0.5 font-heading text-base font-semibold">{p.day}</span>
              <span className={cn("mt-1 h-1.5 w-1.5 rounded-full", isSel && dotClass(date) === "bg-transparent" ? "bg-transparent" : dotClass(date))} />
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
            {formatMinutes(totalMin)} au total • {doneCount} terminée{doneCount > 1 ? "s" : ""}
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
          {!isPro && <span className="rounded bg-primary-container px-1.5 py-0.5 text-[10px] font-bold uppercase text-on-primary-container">Pro</span>}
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
      {multi && (
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 scrollbar-none [&::-webkit-scrollbar]:hidden">
          {[{ id: "all", title: "Tous les cours" }, ...syllabi].map((s) => (
            <button
              key={s.id}
              onClick={() => setCourse(s.id)}
              aria-pressed={course === s.id}
              className={cn(
                "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                course === s.id
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-low text-on-surface-variant"
              )}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      {/* Examen ce jour-là */}
      {exams.map((s) => (
        <div
          key={s.id}
          className="flex items-center gap-3 rounded-xl bg-secondary-fixed p-3 text-on-secondary-fixed-variant"
        >
          <TriangleAlert className="h-5 w-5 shrink-0" />
          <span className="text-sm font-bold">Examen : {s.title}</span>
        </div>
      ))}

      {/* Tâches en retard */}
      {overdue.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-secondary">
            <TriangleAlert className="h-4 w-4" />
            En retard · {overdue.length}
          </div>
          {overdue.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              course={multi ? (courseTitle.get(t.syllabusId) ?? null) : null}
              info={`Prévue le ${shortDate(t.date)}`}
              done={done.has(t.id)}
              late
              onToggle={() => toggle(t.id)}
              onActionComplete={() => setDone((prev) => new Set([...prev, t.id]))}
            />
          ))}
        </div>
      )}

      {/* Sessions du jour */}
      {dayTasks.length > 0 ? (
        <div className="flex flex-col gap-2">
          {overdue.length > 0 && (
            <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Prévues aujourd&apos;hui
            </div>
          )}
          {dayTasks.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              course={multi ? (courseTitle.get(t.syllabusId) ?? null) : null}
              info={null}
              done={done.has(t.id)}
              late={false}
              onToggle={() => toggle(t.id)}
              onActionComplete={() => setDone((prev) => new Set([...prev, t.id]))}
            />
          ))}
        </div>
      ) : (
        overdue.length === 0 &&
        exams.length === 0 && (
          <p className="rounded-xl bg-surface-container-low p-6 text-center text-sm text-on-surface-variant">
            Rien de prévu ce jour-là. Profites-en pour souffler 🙂
          </p>
        )
      )}

      {/* Bilan */}
      <div className="flex flex-col gap-3 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="font-heading text-lg font-semibold">Bilan du jour</span>
          <span className="text-xs font-bold text-primary">
            {doneCount}/{total} accomplie{doneCount > 1 ? "s" : ""}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col rounded-xl bg-surface-container-low p-3">
            <span className="text-xs text-on-surface-variant">Temps de révision</span>
            <span className="mt-1 font-heading text-lg font-bold">{formatMinutes(doneMin)}</span>
            <span className="mt-0.5 text-[11px] font-bold text-tertiary">Sur {formatMinutes(totalMin)} prévu</span>
          </div>
          {nextExam && nextExam.examDate ? (
            <div className="flex flex-col rounded-xl bg-surface-container-low p-3">
              <span className="text-xs text-on-surface-variant">Prochain examen</span>
              <span className="mt-1 font-heading text-lg font-bold">J-{diffDays(today, nextExam.examDate)}</span>
              <span className="mt-0.5 truncate text-[11px] font-bold text-secondary">{nextExam.title}</span>
            </div>
          ) : (
            <div className="flex flex-col rounded-xl bg-surface-container-low p-3">
              <span className="text-xs text-on-surface-variant">Progression globale</span>
              <span className="mt-1 font-heading text-lg font-bold">{globalPct}%</span>
              <span className="mt-0.5 text-[11px] font-bold text-tertiary">Toutes tâches confondues</span>
            </div>
          )}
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

      <UpgradeModal planId="pro" open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}

function TaskRow({
  task,
  course,
  info,
  done,
  late,
  onToggle,
  onActionComplete,
}: {
  task: PlanTask;
  course: string | null;
  info: string | null;
  done: boolean;
  late: boolean;
  onToggle: () => void;
  onActionComplete: () => void;
}) {
  const { kind, label } = parseTitle(task.title);
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 sm:gap-3 rounded-xl p-3 sm:p-3.5 shadow-sm transition-all",
        done ? "bg-surface-container-low opacity-80" : late ? "bg-secondary-fixed/50" : "bg-surface-container-lowest"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        aria-label={done ? "Marquer comme à faire" : "Marquer comme terminée"}
        className={cn(
          "mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-colors",
          done
            ? "bg-tertiary-container text-white"
            : "bg-surface-container-highest text-transparent hover:text-on-surface-variant"
        )}
      >
        <Check className="h-4 w-4" strokeWidth={3} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col pr-1">
        <div className="mb-1 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {done ? (
            <span className="rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-on-tertiary-fixed">
              Terminé ✓
            </span>
          ) : (
            kind && (
              <span className="rounded-full bg-primary-fixed px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-on-primary-fixed">
                {kind}
              </span>
            )
          )}
          <span className="text-[10px] sm:text-[11px] font-bold text-on-surface-variant">⏱️ {task.minutes} min</span>
          {info && <span className="text-[10px] sm:text-[11px] font-bold text-secondary">{info}</span>}
        </div>
        <span className={cn("text-xs sm:text-sm font-semibold break-words", done && "text-on-surface-variant line-through")}>
          {label}
        </span>
        {course && <span className="mt-0.5 text-[11px] sm:text-xs text-on-surface-variant truncate">{course}</span>}
      </div>

      <div className="shrink-0 self-center">
        {task.kind === "read" && (
          <Link
            href={`/dashboard/session/${task.id}`}
            aria-label={done ? "Relire cette section" : "Ouvrir la session de lecture"}
            className={cn(
              "flex h-8 sm:h-9 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 text-xs font-bold shadow-sm active:scale-95",
              done ? "bg-surface-container-high text-primary" : "bg-primary text-on-primary"
            )}
          >
            <BookOpen className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            {done ? "Relire" : "Lire"}
          </Link>
        )}

        {task.kind === "summary" && (
          task.sectionId ? (
            <FicheModalButton
              sectionId={task.sectionId}
              sectionTitle={label}
              taskId={task.id}
              isDone={done}
              onDoneChange={(isDone) => { if (isDone) onActionComplete(); }}
            />
          ) : (
            <Link
              href={`/dashboard/cours/${task.syllabusId}`}
              className="flex h-8 sm:h-9 items-center gap-1 rounded-lg bg-surface-container px-2.5 sm:px-3 text-xs font-bold text-on-surface shadow-sm"
            >
              Fiche
            </Link>
          )
        )}

        {task.kind === "review" && (
          task.sectionId ? (
            <QuizModalButton
              sectionId={task.sectionId}
              sectionTitle={label}
              taskId={task.id}
              isDone={done}
              onDoneChange={(isDone) => { if (isDone) onActionComplete(); }}
            />
          ) : (
            <Link
              href={`/dashboard/cours/${task.syllabusId}`}
              className="flex h-8 sm:h-9 items-center gap-1 rounded-lg bg-surface-container px-2.5 sm:px-3 text-xs font-bold text-on-surface shadow-sm"
            >
              Réviser
            </Link>
          )
        )}
      </div>
    </div>
  );
}