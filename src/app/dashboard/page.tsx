import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  CircleCheck,
  Clock,
  Crown,
  Flame,
  Hourglass,
  Info,
  ListChecks,
  Lock,
  LockOpen,
  MessageCircle,
  Plus,
  Target,
  TriangleAlert,
  Upload,
  Zap,
} from "lucide-react";
import { SyllabusCard } from "@/components/dashboard/syllabus-card";
import { XpProgressionCard } from "@/components/dashboard/xp-progression-card";
import { TodayTasks, type TodayTask } from "@/components/dashboard/today-tasks";
import { ReviewRemindersCard, type ReviewItemWithContext } from "@/components/dashboard/review-reminders-card";
import { WeekSummary } from "@/components/dashboard/week-summary";
import { UpgradeButton } from "@/components/upgrade-modal";
import { whatsappLink } from "@/lib/config";
import {
  buildActivity,
  byDate,
  computeStreak,
  courseStats,
  nextHref,
  type Completion,
  type TaskLite,
} from "@/lib/course-stats";
import {
  addDays,
  formatLongDate,
  formatMinutes,
  formatShortDate,
  toLibrevilleDate,
  todayInLibreville,
} from "@/lib/dates";
import { formatFCFA, getPlan } from "@/lib/plans";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Accueil — Syllabus Cruncher" };

const NOTICES = {
  capacity:
    "Il y a plus de tâches que de jours d'étude : certains jours en contiennent plusieurs. Pour un planning plus léger, augmente le rythme hebdomadaire ou choisis une date d'examen plus lointaine.",
  chunks: "Aucun titre de chapitre détecté : ton texte a été découpé en sections de taille égale.",
  truncated: "Ton syllabus contient plus de 60 sections : seules les 60 premières ont été planifiées.",
  thin: "Ton texte ressemble à un plan de cours : la plupart des sections ne contiennent qu'un titre. La lecture sera courte ; colle le contenu de ton cours pour en tirer davantage.",
} as const;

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
    <div className={cn("w-full overflow-hidden rounded-full bg-surface-container-high", heightClass)}>
      <div className={cn("h-full rounded-full transition-all duration-500", barClass)} style={{ width: `${value}%` }} />
    </div>
  );
}

function AddCourseCard({ showTeasers = true }: { showTeasers?: boolean }) {
  return (
    <div className="rounded-3xl bg-linear-to-br from-primary-fixed/70 to-secondary-fixed/40 p-5 ring-1 ring-outline-variant/30 md:p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-md">
          <Upload className="h-6 w-6" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Un nouveau cours à découper ?</h2>
          <p className="text-sm text-on-surface-variant">
            Colle le texte de ton syllabus ou de ton cours : ton plan de révision est prêt en quelques secondes.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard/import"
              className="flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-95"
            >
              <Plus className="h-4 w-4" />
              Coller du texte
            </Link>
            {showTeasers && (
              <>
                <span className="rounded-full bg-surface-container-lowest/80 px-3 py-1.5 text-xs font-semibold text-on-surface-variant">
                  PDF · bientôt
                </span>
                <span className="rounded-full bg-surface-container-lowest/80 px-3 py-1.5 text-xs font-semibold text-on-surface-variant">
                  Photo · bientôt
                </span>
              </>
            )}
          </div>
        </div>
      </div>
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
  const { data: quizProfile } = await supabase.from("profiles").select("total_xp, quiz_streak, quiz_last_activity_date").eq("id", profile.id).maybeSingle();
  const today = todayInLibreville();

  const { data: syllabiData } = await supabase
    .from("syllabi")
    .select("id, title, exam_date")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  const syllabi = (syllabiData ?? []) as { id: string; title: string; exam_date: string | null }[];

  let tasks: (TaskLite & { section_id?: string | null })[] = [];
  if (syllabi.length) {
    const { data } = await supabase
      .from("tasks")
      .select("id, syllabus_id, section_id, title, scheduled_date, duration_min, status, order_index, kind")
      .in(
        "syllabus_id",
        syllabi.map((s) => s.id)
      );
    tasks = (data ?? []) as (TaskLite & { section_id?: string | null })[];
  }

  const { data: completionData } = await supabase
    .from("tasks")
    .select("completed_at, duration_min")
    .not("completed_at", "is", null)
    .gte("completed_at", `${addDays(today, -90)}T00:00:00Z`);
  const completions = (completionData ?? []) as Completion[];

  // --- Plan et quota ---
  const tier = profile.effectiveTier;
  const plan = getPlan(tier);
  const limit = tier === "premium" ? null : tier === "pro" ? 5 : 1;
  const used = syllabi.length;

  // --- Cours ---
  const cards = syllabi.map((s) => ({ ...s, ...courseStats(s.id, tasks, s.exam_date, today) }));

  // --- Aujourd'hui ---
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
    syllabusId: t.syllabus_id,
    sectionId: t.section_id,
  }));
  const pendingToday = todays.filter((t) => t.status === "todo");
  const goalDone = todays.length - pendingToday.length;
  const goalMinutes = todays.reduce((sum, t) => sum + t.duration_min, 0);
  const doneMinutes = todays.filter((t) => t.status === "completed").reduce((sum, t) => sum + t.duration_min, 0);
  const goalPct = todays.length ? Math.round((goalDone / todays.length) * 100) : 0;
  const nextToday = pendingToday[0] ?? overdue[0] ?? null;
  const nextCourse = nextToday ? syllabi.find((s) => s.id === nextToday.syllabus_id)?.title : null;

  // --- Prochain examen ---
  const upcoming = cards
    .filter((c) => c.daysLeft !== null && c.daysLeft >= 0)
    .sort((a, b) => (a.daysLeft ?? 0) - (b.daysLeft ?? 0))[0];
  const upcomingPct = upcoming && upcoming.total ? Math.round((upcoming.done / upcoming.total) * 100) : 0;
  const upcomingLeft = upcoming ? upcoming.total - upcoming.done : 0;

  // --- Semaine ---
  const streak = computeStreak(completions, today);
  const activity = buildActivity(completions, today, 7);
  const weekMinutes = activity.reduce((sum, d) => sum + d.minutes, 0);
  const weekStart = addDays(today, -6);
  const weekTasks = completions.filter((c) => toLibrevilleDate(c.completed_at) >= weekStart).length;

  // --- Texte d'accueil ---
  const s = (n: number) => (n > 1 ? "s" : "");
  let subtitle: string;
  if (cards.length === 0) {
    subtitle = "Ajoute ton premier cours pour recevoir ton plan de révision.";
  } else if (pendingToday.length > 0) {
    subtitle = `Prêt pour ta session${nextCourse ? ` de ${nextCourse}` : ""} ? ${pendingToday.length} session${s(
      pendingToday.length
    )} restante${s(pendingToday.length)} aujourd'hui.`;
  } else if (todays.length > 0) {
    subtitle = "Journée terminée, bravo ! Reviens demain pour la suite.";
  } else {
    subtitle = "Aucune session prévue aujourd'hui.";
  }
  if (overdue.length > 0) subtitle += ` · ${overdue.length} en retard`;

  // Lecture des prix réels modifiés par l'administrateur
  const { data: dbPlans } = await supabase.from("plans_config").select("id, price");
  const proPrice = dbPlans?.find((p) => p.id === "pro")?.price ?? getPlan("pro").price;

  // Rappels de révision espacée
  let reviewItems: ReviewItemWithContext[] = [];
  try {
    const { data: rawReviewItems } = await supabase
      .from("quiz_review_items")
      .select(`
        id,
        section_id,
        concept,
        last_question,
        citation_exacte_cours,
        due_date,
        interval_days,
        successive_successes,
        sections (
          id,
          title,
          syllabus_id,
          syllabi (
            id,
            title
          )
        )
      `)
      .eq("mastered", false)
      .lte("due_date", addDays(today, 7))
      .order("due_date", { ascending: true });

    type JoinedReviewRow = {
      id: string;
      section_id: string;
      concept: string;
      last_question: string;
      citation_exacte_cours: string;
      due_date: string;
      interval_days: number;
      successive_successes: number;
      sections?: {
        id: string;
        title: string;
        syllabi?: {
          id: string;
          title: string;
        } | null;
      } | null;
    };

    if (rawReviewItems) {
      const rows = rawReviewItems as unknown as JoinedReviewRow[];
      reviewItems = rows
        .filter((r) => r.sections && r.sections.syllabi)
        .map((r) => {
          const sec = r.sections!;
          const syl = sec.syllabi!;
          return {
            id: r.id,
            section_id: r.section_id,
            concept: r.concept,
            last_question: r.last_question,
            citation_exacte_cours: r.citation_exacte_cours,
            due_date: r.due_date,
            interval_days: r.interval_days,
            successive_successes: r.successive_successes,
            sectionTitle: sec.title,
            syllabusId: syl.id,
            courseTitle: syl.title,
          };
        });
    }
  } catch (err) {
    console.error("Dashboard review items fetch error", err);
  }

  return (
    <>
      {Number.isFinite(createdCount) && createdCount > 0 && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-2xl bg-tertiary-fixed px-4 py-3 text-sm font-semibold text-on-tertiary-fixed"
        >
          <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" />
          Ton plan est prêt : {createdCount} tâches planifiées jusqu&apos;à ton examen.
        </p>
      )}
      {notices.map((key) => (
        <p
          key={key}
          role="status"
          className="flex items-start gap-2 rounded-2xl bg-secondary-fixed px-4 py-3 text-sm text-on-secondary-fixed-variant"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {NOTICES[key]}
        </p>
      ))}

      {quizProfile && (quizProfile.total_xp > 0 || quizProfile.quiz_streak > 0) && (
        <XpProgressionCard totalXp={quizProfile.total_xp ?? 0} streak={quizProfile.quiz_streak ?? 0} todayCompleted={quizProfile.quiz_last_activity_date === today} />
      )}

      {/* Accueil + série + objectif */}
      <section className="rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-[26px] font-bold leading-tight tracking-tight md:text-3xl">
                Salut {profile.firstName} <span aria-hidden>👋</span>
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 text-xs font-semibold text-on-surface-variant">
                {tier === "premium" ? (
                  <Crown className="h-3.5 w-3.5 text-secondary" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-outline" />
                )}
                {tier === "premium"
                  ? "Premium"
                  : `Plan ${plan.name} (${used}/${limit ?? "∞"} actif${used > 1 ? "s" : ""})`}
              </span>
            </div>
            <p className="text-sm text-on-surface-variant md:text-base">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <div className="flex items-center gap-2.5 rounded-xl bg-surface-container-low px-3 py-2">
              <Flame
                className={cn("h-6 w-6", streak > 0 ? "text-secondary" : "text-outline")}
                fill={streak > 0 ? "currentColor" : "none"}
              />
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                  Série active
                </span>
                <span className="font-heading text-base font-bold leading-tight">
                  {streak > 0 ? `${streak} jour${s(streak)} d'affilée` : "À démarrer"}
                </span>
              </div>
            </div>
            {tier === "free" && (
              <UpgradeButton className="flex h-11 items-center gap-2 rounded-xl bg-secondary px-4 text-sm font-semibold text-on-secondary shadow-md transition-opacity hover:opacity-95 active:scale-95">
                <Zap className="h-4 w-4" />
                Passer Pro
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[11px] font-bold">
                  {formatFCFA(proPrice)} F/m
                </span>
              </UpgradeButton>
            )}
          </div>
        </div>

        {todays.length > 0 && (
          <div className="mt-4 rounded-2xl bg-surface-container-low p-4">
            <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <Target className="h-5 w-5 text-primary-container" />
                <span className="font-heading text-base font-semibold">Objectif du jour</span>
                <span className="text-xs font-semibold text-on-surface-variant">
                  · {todays.length} session{s(todays.length)} ({formatMinutes(goalMinutes)})
                </span>
              </div>
              <span className="text-sm font-bold text-primary">
                {goalDone} / {todays.length} complété ({goalPct}%)
              </span>
            </div>
            <ProgressBar value={goalPct} barClass="bg-primary-container" heightClass="h-3" />
            <div className="mt-2 flex flex-col gap-0.5 text-xs font-semibold text-on-surface-variant sm:flex-row sm:justify-between">
              <span>
                {goalDone > 0
                  ? `${goalDone} validée${s(goalDone)} (+${formatMinutes(doneMinutes)})`
                  : "Aucune session validée pour l'instant"}
              </span>
              <span className="truncate">
                {nextToday ? `Prochaine étape : ${nextToday.title}` : "Tout est fait pour aujourd'hui"}
              </span>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 md:gap-6">
        {/* Colonne principale */}
        <div className="flex min-w-0 flex-col gap-4 md:col-span-8 md:gap-6">
          {cards.length === 0 && <AddCourseCard showTeasers={tier === "free"} />}

          {todayTasks.length > 0 && <TodayTasks tasks={todayTasks} />}

          {/* Rappels de révision espacée */}
          {cards.length > 0 && (
            <ReviewRemindersCard items={reviewItems} today={today} />
          )}

          {upcoming && upcoming.daysLeft !== null && (
            <section className="relative overflow-hidden rounded-3xl bg-surface-container-lowest p-4 shadow-md ring-1 ring-outline-variant/30 md:p-6">
              <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-secondary-container/10 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-primary-container/10 blur-2xl" />
              <div className="relative flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed-variant">
                    <TriangleAlert className="h-3.5 w-3.5" />
                    {upcoming.daysLeft === 0 ? "Examen aujourd'hui" : `J-${upcoming.daysLeft} avant l'épreuve`}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Prochain examen
                  </span>
                </div>
                <div>
                  <h2 className="font-heading text-2xl font-bold tracking-tight">{upcoming.title}</h2>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
                    <CalendarDays className="h-4 w-4" />
                    {formatLongDate(upcoming.exam_date as string)}
                  </p>
                </div>

                <div className="rounded-2xl bg-surface-container-low p-4">
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-on-surface-variant">Progression de la préparation</span>
                    <span className="font-heading text-lg font-bold text-secondary">{upcomingPct}%</span>
                  </div>
                  <ProgressBar value={upcomingPct} barClass="bg-primary" heightClass="h-3" />
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-2.5">
                      <Clock className="h-5 w-5 shrink-0 text-on-surface-variant" />
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-on-surface-variant">Décompte</span>
                        <span className="text-sm font-bold">
                          {upcoming.daysLeft} jour{s(upcoming.daysLeft)} restant{s(upcoming.daysLeft)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <ListChecks className="h-5 w-5 shrink-0 text-secondary" />
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-on-surface-variant">Tâches</span>
                        <span className="text-sm font-bold text-secondary">
                          {upcomingLeft} restante{s(upcomingLeft)} / {upcoming.total}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Hourglass className="h-5 w-5 shrink-0 text-tertiary" />
                      <div className="flex flex-col">
                        <span className="text-[11px] font-semibold text-on-surface-variant">Charge estimée</span>
                        <span className="text-sm font-bold text-tertiary">
                          ~{formatMinutes(upcoming.remainingMinutes)} d&apos;étude
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Link
                    href="/dashboard/planning"
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.98]"
                  >
                    <CalendarDays className="h-4 w-4" />
                    Voir mon planning complet
                  </Link>
                  {upcoming.nextRead && (
                    <Link
                      href={nextHref(upcoming.nextRead)}
                      className="flex h-12 items-center justify-center gap-2 rounded-xl bg-surface-container px-5 text-sm font-semibold transition-colors hover:bg-surface-container-high"
                    >
                      Continuer la lecture <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </div>
            </section>
          )}

          {cards.length > 0 && (
            <section id="syllabus-list" className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="font-heading text-xl font-semibold tracking-tight">Mes syllabus actifs</h2>
                  <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-surface-container-high px-1.5 text-xs font-bold">
                    {used}
                  </span>
                </div>
                {(limit === null || used < limit) && (
                  <Link
                    href="/dashboard/import"
                    className="flex items-center gap-1 text-sm font-semibold text-primary"
                  >
                    <Plus className="h-4 w-4" />
                    Nouveau syllabus
                  </Link>
                )}
              </div>

              {cards.map((c) => (
                <SyllabusCard
                  key={c.id}
                  id={c.id}
                  title={c.title}
                  total={c.total}
                  done={c.done}
                  next={
                    c.next ? { title: c.next.title, minutes: c.next.duration_min, href: nextHref(c.next) } : null
                  }
                  examLabel={c.daysLeft !== null && c.daysLeft >= 0 ? `J-${c.daysLeft}` : null}
                  examDateLabel={c.exam_date ? formatShortDate(c.exam_date) : null}
                />
              ))}
            </section>
          )}

          {/* Ajouter / slot verrouillé */}
          {tier === "free" && used >= 1 ? (
            <div className="flex flex-col items-center gap-2 rounded-3xl bg-surface-container-low p-5 text-center ring-1 ring-outline-variant/30">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-on-surface-variant">
                <Lock className="h-6 w-6" />
              </span>
              <span className="font-heading text-lg font-semibold">Slot 2/5 verrouillé</span>
              <p className="max-w-sm text-sm text-on-surface-variant">
                Débloque jusqu&apos;à 5 syllabus simultanés avec le Plan Pro ({formatFCFA(proPrice)} FCFA / mois).
              </p>
              <UpgradeButton className="mt-1 flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-4 text-sm font-semibold text-on-secondary shadow-sm transition-transform active:scale-95">
                <LockOpen className="h-4 w-4" />
                Débloquer pour {formatFCFA(proPrice)} FCFA
              </UpgradeButton>
            </div>
          ) : tier === "pro" && limit !== null && used >= limit ? (
            <p className="rounded-2xl bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
              Tu as atteint tes {limit} syllabus actifs. Archive-en un pour en ajouter un nouveau.
            </p>
          ) : (
            cards.length > 0 && <AddCourseCard showTeasers={tier === "free"} />
          )}
        </div>

        {/* Colonne latérale (tablette et ordinateur) */}
        <aside className="flex min-w-0 flex-col gap-4 md:col-span-4 md:gap-6">
          <WeekSummary
            title="Bilan de la semaine"
            subtitle="7 derniers jours"
            minutes={weekMinutes}
            tasks={weekTasks}
            streak={streak}
            days={activity}
          />
          <section className="flex items-start gap-3 rounded-3xl bg-surface-container-low p-4 ring-1 ring-outline-variant/30 md:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tertiary-fixed text-tertiary">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="font-heading text-base font-semibold">Un souci, une idée ?</h2>
              <p className="text-xs text-on-surface-variant">
                Écris-nous sur WhatsApp : on lit tous les messages.
              </p>
              <a
                href={whatsappLink("Bonjour, j'ai une question sur Syllabus Cruncher : ")}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 flex items-center gap-1 text-sm font-semibold text-primary"
              >
                Contacter le support <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}