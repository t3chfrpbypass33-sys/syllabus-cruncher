import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CircleCheck,
  Clock,
  FileUp,
  Flame,
  Gauge,
  Info,
  Lock,
  LockOpen,
  Plus,
  Target,
  Timer,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { SyllabusCard } from "@/components/dashboard/syllabus-card";
import { TodayTasks, type TodayTask } from "@/components/dashboard/today-tasks";
import { UpgradeButton } from "@/components/upgrade-modal";
import { addDays, diffDays, formatMinutes, toLibrevilleDate, todayInLibreville } from "@/lib/dates";
import { formatFCFA, getPlan } from "@/lib/plans";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Accueil — Syllabus Cruncher" };

type TaskRow = {
  id: string;
  syllabus_id: string;
  title: string;
  scheduled_date: string;
  duration_min: number;
  status: "todo" | "completed";
  order_index: number;
  kind: "read" | "summary" | "review" | null;
};

const NOTICES = {
  capacity:
    "Il y a plus de tâches que de jours d'étude : certains jours en contiennent plusieurs. Pour un planning plus léger, augmente le rythme hebdomadaire ou choisis une date d'examen plus lointaine.",
  chunks: "Aucun titre de chapitre détecté : ton texte a été découpé en sections de taille égale.",
  truncated: "Ton syllabus contient plus de 60 sections : seules les 60 premières ont été planifiées.",
  thin: "Ton texte ressemble à un plan de cours : la plupart des sections ne contiennent qu'un titre. La lecture sera courte ; colle le contenu de ton cours pour en tirer davantage.",
} as const;

const examDateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const byDate = (a: TaskRow, b: TaskRow) =>
  a.scheduled_date.localeCompare(b.scheduled_date) || a.order_index - b.order_index;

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
      <div className={`h-full rounded-full transition-all duration-500 ${barClass}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; notice?: string }>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const { created, notice } = await searchParams;
  const createdCount = Number.parseInt(created ?? "", 10);
  const notices = (notice ?? "").split(",").filter((k): k is keyof typeof NOTICES => k in NOTICES);

  const supabase = await createClient();
  const today = todayInLibreville();

  const { data: syllabiData } = await supabase
    .from("syllabi")
    .select("id, title, exam_date")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  const syllabi = (syllabiData ?? []) as { id: string; title: string; exam_date: string | null }[];

  const ids = syllabi.map((s) => s.id);
  let tasks: TaskRow[] = [];
  if (ids.length) {
    const { data } = await supabase
      .from("tasks")
      .select("id, syllabus_id, title, scheduled_date, duration_min, status, order_index, kind")
      .in("syllabus_id", ids);
    tasks = (data ?? []) as TaskRow[];
  }

  const since = addDays(today, -90);
  const { data: completionData } = await supabase
    .from("tasks")
    .select("completed_at, duration_min")
    .not("completed_at", "is", null)
    .gte("completed_at", `${since}T00:00:00Z`);
  const completions = (completionData ?? []) as { completed_at: string; duration_min: number }[];

  // --- Plan et quota ---
  const tier = profile.effectiveTier;
  const plan = getPlan(tier);
  const limit = tier === "premium" ? null : tier === "pro" ? 5 : 1;
  const used = syllabi.length;

  // --- Syllabus ---
  const cards = syllabi.map((s) => {
    const list = tasks.filter((t) => t.syllabus_id === s.id);
    const done = list.filter((t) => t.status === "completed").length;
    const next = list.filter((t) => t.status === "todo").sort(byDate)[0] ?? null;
    const daysLeft = s.exam_date ? diffDays(today, s.exam_date) : null;
    return { ...s, total: list.length, done, next, daysLeft };
  });

  // --- Tâches du jour ---
  const todays = tasks.filter((t) => t.scheduled_date === today).sort(byDate);
  const overdue = tasks
    .filter((t) => t.status === "todo" && t.scheduled_date < today)
    .sort(byDate)
    .slice(0, 3);
  const todayTasks: TodayTask[] = [...overdue, ...todays].map((t) => ({
    id: t.id,
    title: t.title,
    minutes: t.duration_min,
    label: t.scheduled_date < today ? "En retard" : "Aujourd'hui",
    late: t.scheduled_date < today,
    done: t.status === "completed",
    kind: t.kind,
  }));
  const goalMinutes = todays.reduce((sum, t) => sum + t.duration_min, 0);
  const goalDone = todays.filter((t) => t.status === "completed").length;
  const goalPct = todays.length ? Math.round((goalDone / todays.length) * 100) : 0;

  // --- Prochain examen ---
  const upcoming = cards
    .filter((c) => c.daysLeft !== null && c.daysLeft >= 0)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0];
  const upcomingPct = upcoming && upcoming.total ? Math.round((upcoming.done / upcoming.total) * 100) : 0;

  // --- Statistiques ---
  const totalTasks = tasks.length;
  const totalDone = tasks.filter((t) => t.status === "completed").length;
  const globalPct = totalTasks ? Math.round((totalDone / totalTasks) * 100) : 0;

  const completedDates = new Set(completions.map((c) => toLibrevilleDate(c.completed_at)));
  let streak = 0;
  let cursor = completedDates.has(today) ? today : addDays(today, -1);
  while (completedDates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  const weekStart = addDays(today, -6);
  const weekMinutes = completions
    .filter((c) => toLibrevilleDate(c.completed_at) >= weekStart)
    .reduce((sum, c) => sum + c.duration_min, 0);

  return (
    <>
      {/* Bandeaux après création d'un syllabus */}
      {Number.isFinite(createdCount) && createdCount > 0 && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl bg-tertiary-fixed px-3 py-2.5 text-sm font-semibold text-on-tertiary-fixed"
        >
          <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" />
          Ton plan est prêt : {createdCount} tâches planifiées jusqu&apos;à ton examen.
        </p>
      )}
      {notices.map((key) => (
        <p
          key={key}
          role="status"
          className="flex items-start gap-2 rounded-xl bg-secondary-fixed px-3 py-2.5 text-sm text-on-secondary-fixed-variant"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {NOTICES[key]}
        </p>
      ))}

      {/* 1. Bienvenue + forfait */}
      <section className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <h1 className="font-heading text-[22px] font-semibold leading-7 tracking-tight">
              Salut {profile.firstName} 👋
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
              <Target className="h-4 w-4 shrink-0 text-primary" />
              {todays.length > 0 ? (
                <span>
                  Objectif du jour :{" "}
                  <strong className="font-semibold text-on-surface">
                    {todays.length} session{todays.length > 1 ? "s" : ""} ({formatMinutes(goalMinutes)})
                  </strong>
                </span>
              ) : (
                <span>Aucune session prévue aujourd&apos;hui</span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-bold tracking-wider text-on-surface-variant">
              Plan {plan.name} ({used}/{limit ?? "∞"})
            </span>
            {tier === "free" && (
              <UpgradeButton className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-secondary shadow-sm transition-transform active:scale-95">
                Passer Pro <Zap className="h-3 w-3" />
              </UpgradeButton>
            )}
          </div>
        </div>
        {todays.length > 0 && (
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="flex-1">
              <ProgressBar value={goalPct} barClass="bg-primary" />
            </div>
            <span className="text-[11px] font-bold tracking-wider text-primary">
              {goalDone} / {todays.length} complété
            </span>
          </div>
        )}
      </section>

      {/* 2. Prochain examen */}
      {upcoming && upcoming.daysLeft !== null && (
        <section className="flex flex-col gap-2 rounded-xl bg-surface-container-lowest p-4 shadow-md">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed-variant">
              <TriangleAlert className="h-3.5 w-3.5" />
              {upcoming.daysLeft === 0 ? "Examen aujourd'hui" : `J-${upcoming.daysLeft} avant l'épreuve`}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              Prochain examen
            </span>
          </div>
          <div>
            <h2 className="font-heading text-lg font-semibold">{upcoming.title}</h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {examDateFormat.format(new Date(`${upcoming.exam_date}T00:00:00Z`))}
            </p>
          </div>
          <div className="flex flex-col gap-1.5 rounded-lg bg-surface-container-low p-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-on-surface-variant">Progression de la préparation</span>
              <span className="font-bold text-primary">{upcomingPct}%</span>
            </div>
            <ProgressBar value={upcomingPct} barClass="bg-primary" heightClass="h-2.5" />
            <div className="flex items-center justify-between pt-1 text-[11px] font-bold tracking-wider text-on-surface-variant">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {upcoming.daysLeft} jour{upcoming.daysLeft > 1 ? "s" : ""} restant{upcoming.daysLeft > 1 ? "s" : ""}
              </span>
              <span className="font-semibold text-secondary">
                {upcoming.total - upcoming.done} tâche{upcoming.total - upcoming.done > 1 ? "s" : ""} restante
                {upcoming.total - upcoming.done > 1 ? "s" : ""}
              </span>
            </div>
          </div>
          <Link
            href="/dashboard/planning"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-primary-container text-sm font-semibold text-on-primary shadow-sm transition-transform active:scale-[0.98]"
          >
            Voir mon planning
          </Link>
        </section>
      )}

      {/* 3. Syllabus actifs */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <h2 className="font-heading text-lg font-semibold">Mes syllabus actifs</h2>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-container-high text-[10px] font-bold">
            {used}
          </span>
        </div>

        {cards.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-surface-container-low p-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-primary">
              <FileUp className="h-6 w-6" />
            </span>
            <span className="font-heading text-lg font-semibold">Importe ton premier syllabus</span>
            <p className="max-w-xs text-xs text-on-surface-variant">
              Colle le texte de ton plan de cours et obtiens ton planning de révision en quelques secondes.
            </p>
            <Link
              href="/dashboard/import"
              className="mt-1 flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-95"
            >
              <Zap className="h-4 w-4" />
              Cruncher mon syllabus
            </Link>
          </div>
        )}

        {cards.map((c) => (
          <SyllabusCard
            key={c.id}
            id={c.id}
            title={c.title}
            total={c.total}
            done={c.done}
            next={c.next ? { title: c.next.title, minutes: c.next.duration_min } : null}
            examLabel={c.daysLeft !== null && c.daysLeft >= 0 ? `J-${c.daysLeft}` : null}
          />
        ))}

        {/* Slot verrouillé (plan gratuit) */}
        {tier === "free" && used >= 1 && (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-surface-container-low p-4 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant">
              <Lock className="h-6 w-6" />
            </span>
            <div className="flex max-w-xs flex-col gap-0.5">
              <span className="font-heading text-lg font-semibold">Slot 2/5 verrouillé</span>
              <p className="text-xs text-on-surface-variant">
                Débloque jusqu&apos;à 5 syllabus simultanés avec le Plan Pro ({formatFCFA(getPlan("pro").price)} FCFA /
                mois).
              </p>
            </div>
            <UpgradeButton className="flex items-center gap-1.5 rounded-lg bg-secondary px-4 py-2 text-xs font-semibold text-on-secondary shadow-sm transition-transform active:scale-95">
              <LockOpen className="h-4 w-4" />
              Débloquer pour {formatFCFA(getPlan("pro").price)} FCFA
            </UpgradeButton>
          </div>
        )}

        {/* Ajouter un syllabus (il reste de la place) */}
        {used >= 1 && (limit === null || used < limit) && (
          <Link
            href="/dashboard/import"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-surface-container text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Ajouter un syllabus
          </Link>
        )}
        {tier === "pro" && limit !== null && used >= limit && (
          <p className="rounded-xl bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
            Tu as atteint tes {limit} syllabus actifs. Archive-en un pour en ajouter un nouveau.
          </p>
        )}
      </section>

      {/* 4. Tâches du jour */}
      {todayTasks.length > 0 && <TodayTasks tasks={todayTasks} />}
      {cards.length > 0 && todayTasks.length === 0 && (
        <p className="rounded-xl bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
          Rien à faire aujourd&apos;hui. Profites-en pour souffler, ton plan continue demain. 🙂
        </p>
      )}

      {/* 5. Statistiques */}
      {cards.length > 0 && (
        <section className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold">Statistiques de révision</h2>
          <div className="grid grid-cols-3 gap-2">
            <div className="flex flex-col items-center justify-between rounded-xl bg-surface-container-lowest p-3 text-center shadow-sm">
              <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface-container text-primary">
                <Gauge className="h-4 w-4" />
              </span>
              <span className="font-heading text-lg font-bold text-primary">{globalPct}%</span>
              <span className="mt-0.5 text-[10px] font-bold leading-tight tracking-wider text-on-surface-variant">
                Progression globale
              </span>
            </div>
            <div className="flex flex-col items-center justify-between rounded-xl bg-surface-container-lowest p-3 text-center shadow-sm">
              <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-secondary-fixed text-secondary">
                <Flame className="h-4 w-4" />
              </span>
              <span className="font-heading text-lg font-bold text-secondary">
                {streak} jour{streak > 1 ? "s" : ""}
              </span>
              <span className="mt-0.5 text-[10px] font-bold leading-tight tracking-wider text-on-surface-variant">
                Série active
              </span>
            </div>
            <div className="flex flex-col items-center justify-between rounded-xl bg-surface-container-lowest p-3 text-center shadow-sm">
              <span className="mb-1 flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-high text-on-surface">
                <Timer className="h-4 w-4" />
              </span>
              <span className="font-heading text-lg font-bold">{formatMinutes(weekMinutes)}</span>
              <span className="mt-0.5 text-[10px] font-bold leading-tight tracking-wider text-on-surface-variant">
                Cette semaine
              </span>
            </div>
          </div>
        </section>
      )}
    </>
  );
}