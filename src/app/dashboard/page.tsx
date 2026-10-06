import type { Metadata } from "next";
import {
  BookOpen,
  ChevronRight,
  CirclePlay,
  Clock,
  Flame,
  Gauge,
  Lock,
  LockOpen,
  Target,
  Timer,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { PomodoroButton } from "@/components/dashboard/pomodoro-button";
import { TodayTasks } from "@/components/dashboard/today-tasks";
import { dailyGoal, exam, plan, stats, syllabus, todayTasks, user } from "@/lib/mock-data";
import { UpgradeButton } from "@/components/upgrade-modal";

export const metadata: Metadata = { title: "Accueil — Syllabus Cruncher" };

function ProgressBar({
  value,
  barClass,
  heightClass = "h-2",
}: {
  value: number;
  barClass: string;
  heightClass?: string;
}) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-surface-container ${heightClass}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${barClass}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export default function DashboardPage() {
  const goalPct = Math.round((dailyGoal.done / dailyGoal.sessions) * 100);
  const syllabusPct = Math.round((syllabus.tasksDone / syllabus.tasksTotal) * 100);

  return (
    <>
      {/* 1. Bienvenue + forfait */}
      <section className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <h1 className="font-heading text-[22px] font-semibold leading-7 tracking-tight">
              Salut {user.firstName} 👋
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
              <Target className="h-4 w-4 text-primary" />
              <span>
                Objectif du jour :{" "}
                <strong className="font-semibold text-on-surface">
                  {dailyGoal.sessions} sessions ({dailyGoal.minutes} min)
                </strong>
              </span>
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-surface-variant">
              Plan {plan.name} ({plan.used}/{plan.max})
            </span>
            <UpgradeButton className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-secondary shadow-sm transition-transform active:scale-95">
              Passer Pro <Zap className="h-3 w-3" />
            </UpgradeButton>
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex-1">
            <ProgressBar value={goalPct} barClass="bg-primary" />
          </div>
          <span className="text-[10px] font-bold tracking-wider text-primary">
            {dailyGoal.done} / {dailyGoal.sessions} complété
          </span>
        </div>
      </section>

      {/* 2. Épreuve imminente */}
      <section className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-md">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed-variant">
            <TriangleAlert className="h-3.5 w-3.5" />
            J-{exam.daysLeft} avant l&apos;épreuve
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            Session finale
          </span>
        </div>
        <div>
          <h2 className="font-heading text-lg font-semibold">{exam.title}</h2>
          <p className="mt-0.5 text-xs text-on-surface-variant">
            {exam.place} • Coefficient {exam.coefficient}
          </p>
        </div>
        <div className="flex flex-col gap-1.5 rounded-lg bg-surface-container-low p-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-on-surface-variant">Préparation globale</span>
            <span className="font-bold text-primary">{exam.readiness}% prêt</span>
          </div>
          <ProgressBar value={exam.readiness} barClass="bg-primary" heightClass="h-2.5" />
          <div className="flex items-center justify-between pt-1 text-[10px] font-bold tracking-wider text-on-surface-variant">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              Temps restant : {exam.timeLeft}
            </span>
            <span className="font-semibold text-secondary">
              {exam.remainingTasks} micro-tâches restantes
            </span>
          </div>
        </div>
        <PomodoroButton minutes={25} />
      </section>

      {/* 3. Syllabus actifs */}
      <section className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <h2 className="font-heading text-lg font-semibold">Mes Syllabus actifs</h2>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-container-high text-[10px] font-bold">
              {plan.used}
            </span>
          </div>
          <button className="flex items-center gap-0.5 text-[10px] font-bold tracking-wider text-primary">
            Gérer <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container-high text-primary">
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate font-heading text-lg font-semibold">{syllabus.title}</span>
                <span className="text-xs text-on-surface-variant">
                  {syllabus.pages} pages croquées
                </span>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-tertiary-fixed">
              Actif
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-wider">
              <span className="text-on-surface-variant">Progression des fiches</span>
              <span className="font-semibold text-on-surface">
                {syllabus.tasksDone} / {syllabus.tasksTotal} tâches ({syllabusPct}%)
              </span>
            </div>
            <ProgressBar value={syllabusPct} barClass="bg-tertiary" heightClass="h-1.5" />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low p-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <CirclePlay className="h-5 w-5 shrink-0 text-primary" />
              <div className="flex min-w-0 flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Prochaine étape
                </span>
                <span className="truncate text-xs font-semibold">{syllabus.next.title}</span>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-surface-container-highest px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-surface-variant">
              ⏱️ {syllabus.next.minutes} min
            </span>
          </div>
        </div>

        {/* Slot verrouillé */}
        <div className="flex flex-col items-center gap-2 rounded-xl bg-surface-container-low p-4 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant">
            <Lock className="h-6 w-6" />
          </span>
          <div className="flex max-w-70 flex-col gap-0.5">
            <span className="font-heading text-lg font-semibold">
              Slot {plan.used + 1}/{plan.proMax} verrouillé
            </span>
            <p className="text-xs text-on-surface-variant">
              Débloquez jusqu&apos;à {plan.proMax} syllabus simultanés avec le Plan Pro (
              {plan.proPrice} FCFA / mois).
            </p>
          </div>
          <UpgradeButton className="flex items-center gap-1.5 rounded-lg bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary shadow-sm transition-transform active:scale-95">
            <LockOpen className="h-4 w-4" />
            Débloquer pour {plan.proPrice} FCFA
          </UpgradeButton>
        </div>
      </section>

      {/* 4. Tâches du jour (interactif) */}
      <TodayTasks tasks={todayTasks} />

      {/* 5. Statistiques */}
      <section className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold">Statistiques de révision</h2>
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col items-center justify-between rounded-xl bg-surface-container-lowest p-3 text-center shadow-sm">
            <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface-container text-primary">
              <Gauge className="h-4 w-4" />
            </span>
            <span className="font-heading text-lg font-bold text-primary">{stats.progress}%</span>
            <span className="mt-0.5 text-[10px] font-bold leading-tight tracking-wider text-on-surface-variant">
              Progression globale
            </span>
          </div>
          <div className="flex flex-col items-center justify-between rounded-xl bg-surface-container-lowest p-3 text-center shadow-sm">
            <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-secondary-fixed text-secondary">
              <Flame className="h-4 w-4" />
            </span>
            <span className="font-heading text-lg font-bold text-secondary">
              {stats.streakDays} jours
            </span>
            <span className="mt-0.5 text-[10px] font-bold leading-tight tracking-wider text-on-surface-variant">
              Série active
            </span>
          </div>
          <div className="flex flex-col items-center justify-between rounded-xl bg-surface-container-lowest p-3 text-center shadow-sm">
            <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-high text-on-surface">
              <Timer className="h-4 w-4" />
            </span>
            <span className="font-heading text-lg font-bold">{stats.weekTime}</span>
            <span className="mt-0.5 text-[10px] font-bold leading-tight tracking-wider text-on-surface-variant">
              Cette semaine
            </span>
          </div>
        </div>
      </section>
    </>
  );
}