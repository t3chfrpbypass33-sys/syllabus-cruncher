import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, Check, FileText, Info, RotateCcw } from "lucide-react";
import { diffDays, formatMinutes, formatShortDate, todayInLibreville } from "@/lib/dates";
import { countWords } from "@/lib/reading";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { QuizModalButton } from "@/components/course/quiz-modal";
import { SectionQuizProgress } from "@/components/course/section-quiz-progress";
import { calculateSpacedRepetition } from "@/lib/gamification";

export const metadata: Metadata = { title: "Détail du cours — Syllabus Cruncher" };

type SectionRow = { id: string; position: number; title: string; content: string };
type TaskRow = {
  id: string;
  section_id: string | null;
  kind: "read" | "summary" | "review" | null;
  part: number | null;
  parts: number | null;
  scheduled_date: string;
  duration_min: number;
  status: "todo" | "completed";
  order_index: number;
};

const KIND_LABEL = { read: "Lecture", summary: "Fiche", review: "Révision" } as const;

function excerpt(content: string): string {
  const flat = content.replace(/\s+/g, " ").trim();
  return flat.length > 170 ? `${flat.slice(0, 167)}…` : flat;
}

function TaskLine({ task, today }: { task: TaskRow; today: string }) {
  const done = task.status === "completed";
  const late = !done && task.scheduled_date < today;
  const kind = task.kind ? KIND_LABEL[task.kind] : "Tâche";
  const part = task.parts && task.part ? ` (partie ${task.part}/${task.parts})` : "";

  return (
    <li
      className={cn(
        "flex items-center gap-3 rounded-2xl px-3 py-2.5",
        done ? "bg-surface-container-low" : "bg-surface-container"
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md",
          done ? "bg-tertiary-container text-white" : "bg-surface-container-highest text-transparent"
        )}
      >
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className={cn("text-sm font-semibold", done && "text-on-surface-variant")}>
          {kind}
          {part}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-on-surface-variant">
          <span className={cn(late && "font-semibold text-secondary")}>
            {done ? "Terminé" : late ? `En retard, prévu le ${formatShortDate(task.scheduled_date)}` : formatShortDate(task.scheduled_date)}
          </span>
          <span>{task.duration_min} min</span>
        </span>
      </div>
      {task.kind === "read" && (
        <Link
          href={`/dashboard/session/${task.id}`}
          className={cn(
            "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm active:scale-95",
            done ? "bg-surface-container-high text-primary" : "bg-primary text-on-primary"
          )}
        >
          <BookOpen className="h-4 w-4" />
          {done ? "Relire" : "Lire"}
        </Link>
      )}

      {task.kind === "summary" && (
        <Link
          href={`/dashboard/session/${task.id}`}
          className={cn(
            "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm active:scale-95",
            done ? "bg-surface-container-high text-primary" : "bg-secondary text-on-secondary"
          )}
        >
          <FileText className="h-4 w-4" />
          {done ? "Revoir fiche" : "Fiche"}
        </Link>
      )}

      {task.kind === "review" && (
        task.section_id ? (
          <QuizModalButton
            sectionId={task.section_id}
            sectionTitle={`Révision${part ? ` · ${kind}${part}` : ""}`}
          />
        ) : (
          <a
            href="#sections"
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-surface-container px-3 text-xs font-bold text-on-surface shadow-sm transition-colors hover:bg-surface-container-high"
          >
            <RotateCcw className="h-4 w-4" />
            Réviser le cours
          </a>
        )
      )}
    </li>
  );
}

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: syllabus } = await supabase
    .from("syllabi")
    .select("id, title, exam_date, is_active")
    .eq("id", id)
    .maybeSingle();
  if (!syllabus) notFound();

  const [sectionsRes, tasksRes] = await Promise.all([
    supabase.from("sections").select("id, position, title, content").eq("syllabus_id", id).order("position"),
    supabase
      .from("tasks")
      .select("id, section_id, kind, part, parts, scheduled_date, duration_min, status, order_index")
      .eq("syllabus_id", id)
      .order("order_index"),
  ]);
  const sections = (sectionsRes.data ?? []) as SectionRow[];
  const tasks = (tasksRes.data ?? []) as TaskRow[];
  const sectionIds = sections.map((section) => section.id);
  const submissionsRes = sectionIds.length
    ? await supabase.from("quiz_submissions")
        .select("section_id, score, total, percentage, notions_a_revoir, created_at")
        .in("section_id", sectionIds).order("created_at", { ascending: false }).limit(500)
    : { data: [], error: null };
  const { data: migrationStatus, error: migrationStatusError } = await supabase.rpc("get_quiz_progress_status");
  const quizPersistenceActive = !migrationStatusError && migrationStatus?.active === true && migrationStatus?.version >= 2;
  const reminderRes = quizPersistenceActive && sectionIds.length
    ? await supabase.from("quiz_review_items")
        .select("section_id, concept, last_question, citation_exacte_cours, successive_successes, interval_days, due_date, mastered")
        .in("section_id", sectionIds).order("due_date", { ascending: true })
    : { data: [], error: null };

  const progressBySection = new Map<string, { attempts: number; best: number; latest: number | null; history: number[]; notions: Array<{ concept: string; question: string; citation_exacte_cours: string }>; submissions: Array<{ percentage: number; created_at: string }> }>();
  for (const row of submissionsRes.data ?? []) {
    const prior = progressBySection.get(row.section_id);
    progressBySection.set(row.section_id, {
      attempts: (prior?.attempts ?? 0) + 1,
      best: Math.max(prior?.best ?? 0, row.percentage ?? 0),
      latest: prior?.latest ?? row.percentage ?? null,
      history: [...(prior?.history ?? []), row.percentage ?? 0].slice(0, 6),
      notions: prior?.notions ?? (Array.isArray(row.notions_a_revoir) ? row.notions_a_revoir : []),
      submissions: [...(prior?.submissions ?? []), { percentage: row.percentage ?? 0, created_at: row.created_at }],
    });
  }

  const remindersBySection = new Map<string, Array<{ concept: string; question: string; citation_exacte_cours: string; successive_successes: number; interval_days: number; due_date: string; mastered: boolean }>>();
  for (const row of reminderRes.data ?? []) {
    const current = remindersBySection.get(row.section_id) ?? [];
    current.push({
      concept: row.concept,
      question: row.last_question,
      citation_exacte_cours: row.citation_exacte_cours,
      successive_successes: row.successive_successes,
      interval_days: row.interval_days,
      due_date: row.due_date,
      mastered: row.mastered,
    });
    remindersBySection.set(row.section_id, current);
  }

  const today = todayInLibreville();
  const todo = tasks.filter((t) => t.status === "todo");
  const done = tasks.length - todo.length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const remainingMinutes = todo.reduce((sum, t) => sum + t.duration_min, 0);
  const nextRead = todo.find((t) => t.kind === "read") ?? null;
  const daysLeft = syllabus.exam_date ? diffDays(today, syllabus.exam_date as string) : null;

  const reviews = tasks.filter((t) => t.kind === "review");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 md:gap-6">
      <Link href="/dashboard/cours" className="flex w-fit items-center gap-1.5 text-sm font-semibold text-primary">
        <ArrowLeft className="h-4 w-4" />
        Mes cours
      </Link>

      <section className="rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-bold leading-tight tracking-tight md:text-3xl">
              {syllabus.title as string}
            </h1>
            {syllabus.exam_date && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
                <CalendarDays className="h-4 w-4" />
                Examen le {formatShortDate(syllabus.exam_date as string)}
                {daysLeft !== null && daysLeft >= 0 ? `, dans ${daysLeft} jour${daysLeft > 1 ? "s" : ""}` : ""}
              </p>
            )}
          </div>
          {!syllabus.is_active && (
            <span className="rounded-full bg-surface-container-highest px-2.5 py-1 text-[11px] font-bold text-on-surface-variant">
              Archivé
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-on-surface-variant">
              {done} / {tasks.length} tâches
            </span>
            <span>{pct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full rounded-full bg-tertiary transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          {remainingMinutes > 0 && (
            <p className="mt-1 text-xs text-on-surface-variant">
              Il reste environ {formatMinutes(remainingMinutes)} d&apos;étude.
            </p>
          )}
        </div>

        {nextRead && syllabus.is_active && (
          <Link
            href={`/dashboard/session/${nextRead.id}`}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.98]"
          >
            <BookOpen className="h-4 w-4" />
            Lire la prochaine section
          </Link>
        )}
      </section>

      {sections.length === 0 ? (
        <div className="flex items-start gap-3 rounded-3xl bg-surface-container-high p-5 text-sm text-on-surface-variant">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
          <div className="flex flex-col gap-2">
            <p>
              Ce cours a été importé avant l&apos;arrivée de la lecture : ses sections ne sont pas enregistrées.
              Réimporte-le pour lire chaque section dans l&apos;application.
            </p>
            <Link href="/dashboard/import" className="w-fit font-semibold text-primary">
              Importer à nouveau
            </Link>
          </div>
        </div>
      ) : (
        <section className="flex flex-col gap-3" aria-label="Sections du cours">
          <h2 className="font-heading text-xl font-semibold tracking-tight">
            Sections <span className="text-on-surface-variant">({sections.length})</span>
          </h2>
          {sections.map((s) => {
            const words = countWords(s.content);
            const own = tasks.filter((t) => t.section_id === s.id && t.kind !== "review");
            const text = excerpt(s.content);
            return (
              <article
                key={s.id}
                id={`section-${s.id}`}
                className="rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-5 scroll-mt-20"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg font-semibold leading-snug">{s.title}</h3>
                    <p className="mt-0.5 text-xs text-on-surface-variant">
                      {words < 5 ? "Titre seul, sans texte" : `${words} mots`}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-surface-container px-2.5 py-1 text-[11px] font-bold text-on-surface-variant">
                    Section {s.position + 1}
                  </span>
                </div>
                {text && <p className="mt-2 line-clamp-2 text-sm text-on-surface-variant">{text}</p>}
                <div className="mt-3 flex flex-wrap gap-2"><QuizModalButton sectionId={s.id} sectionTitle={s.title} /></div>
                {(() => {
                  const progress = progressBySection.get(s.id);
                  const migrationPending = !quizPersistenceActive || Boolean(submissionsRes.error) || Boolean(reminderRes.error);
                  return (
                    <SectionQuizProgress
                      attempts={progress?.attempts ?? 0}
                      bestPercentage={progress?.best ?? 0}
                      latestPercentage={progress?.latest ?? null}
                      scoreHistory={progress?.history ?? []}
                      notionsARevoir={progress?.notions ?? []}
                      spacedRepetition={progress ? calculateSpacedRepetition(progress.submissions, today) : undefined}
                      reminders={remindersBySection.get(s.id) ?? []}
                      isMigrationPending={migrationPending}
                    />
                  );
                })()}
                {own.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-2">
                    {own.map((t) => (
                      <TaskLine key={t.id} task={t} today={today} />
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </section>
      )}

      {reviews.length > 0 && (
        <section className="flex flex-col gap-3" aria-label="Révisions finales">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Révisions finales</h2>
          <ul className="flex flex-col gap-2">
            {reviews.map((t) => (
              <TaskLine key={t.id} task={t} today={today} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
