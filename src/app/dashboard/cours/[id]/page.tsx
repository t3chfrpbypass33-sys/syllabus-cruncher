import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, Clock3, ListChecks, Play, Sparkles } from "lucide-react";
import { CourseTaskRow } from "@/components/course/course-task-row";
import { byDate, nextHref, type TaskLite } from "@/lib/course-stats";
import { diffDays, formatMinutes, formatShortDate, todayInLibreville } from "@/lib/dates";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Détail du cours — Syllabus Cruncher" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Course = {
  id: string;
  title: string;
  exam_date: string | null;
  is_active: boolean;
  session_duration_min: number | null;
  sessions_per_week: number | null;
};
type Section = { id: string; position: number; title: string; content: string };
type CourseTask = TaskLite & { section_id: string | null };

function excerpt(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 170 ? `${clean.slice(0, 167)}…` : clean;
}

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: courseData, error: courseError } = await supabase
    .from("syllabi")
    .select("id, title, exam_date, is_active, session_duration_min, sessions_per_week")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();

  if (courseError) throw new Error("Impossible de charger ce cours.");
  if (!courseData) notFound();
  const course = courseData as Course;

  const [sectionsRes, tasksRes] = await Promise.all([
    supabase
      .from("sections")
      .select("id, position, title, content")
      .eq("syllabus_id", course.id)
      .order("position", { ascending: true }),
    supabase
      .from("tasks")
      .select("id, syllabus_id, section_id, title, scheduled_date, duration_min, status, order_index, kind")
      .eq("syllabus_id", course.id),
  ]);

  if (sectionsRes.error || tasksRes.error) throw new Error("Impossible de charger le plan du cours.");

  const sections = (sectionsRes.data ?? []) as Section[];
  const tasks = ((tasksRes.data ?? []) as CourseTask[]).sort(byDate);
  const todo = tasks.filter((task) => task.status === "todo");
  const done = tasks.length - todo.length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const remainingMinutes = todo.reduce((sum, task) => sum + task.duration_min, 0);
  const next = todo[0] ?? null;
  const today = todayInLibreville();
  const daysLeft = course.exam_date ? diffDays(today, course.exam_date) : null;
  const generalTasks = tasks.filter((task) => !task.section_id);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Link href="/dashboard/cours" className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-primary">
        <ArrowLeft className="h-4 w-4" /> Mes cours
      </Link>

      <section className="overflow-hidden rounded-3xl bg-surface-container-lowest p-5 shadow-sm ring-1 ring-outline-variant/30 md:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-fixed text-primary">
              <BookOpen className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-tertiary-fixed px-2.5 py-1 text-[11px] font-bold text-on-tertiary-fixed">
                  {course.is_active ? "Actif" : "Archivé"}
                </span>
                {daysLeft !== null && daysLeft >= 0 && (
                  <span className="rounded-full bg-secondary-fixed px-2.5 py-1 text-[11px] font-bold text-on-secondary-fixed-variant">
                    J-{daysLeft}
                  </span>
                )}
              </div>
              <h1 className="font-heading text-3xl font-bold leading-tight tracking-tight">{course.title}</h1>
              <p className="mt-2 text-sm text-on-surface-variant">
                {sections.length} section{sections.length > 1 ? "s" : ""} · {tasks.length} tâche{tasks.length > 1 ? "s" : ""}
                {course.exam_date ? ` · examen le ${formatShortDate(course.exam_date)}` : ""}
              </p>
            </div>
          </div>

          {next ? (
            <Link
              href={nextHref(next)}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-on-primary shadow-md transition-transform active:scale-95"
            >
              <Play className="h-4 w-4" fill="currentColor" /> Continuer
            </Link>
          ) : (
            <span className="rounded-xl bg-tertiary-fixed px-4 py-3 text-sm font-bold text-on-tertiary-fixed">Cours terminé 🎉</span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-surface-container-low p-4">
            <p className="text-xs font-semibold text-on-surface-variant">Progression</p>
            <p className="mt-1 font-heading text-2xl font-bold text-primary">{pct}%</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-container">
              <div className="h-full rounded-full bg-tertiary" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="rounded-2xl bg-surface-container-low p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant"><Clock3 className="h-4 w-4" /> Reste à faire</p>
            <p className="mt-1 font-heading text-2xl font-bold">{formatMinutes(remainingMinutes)}</p>
            <p className="text-xs text-on-surface-variant">{todo.length} tâche{todo.length > 1 ? "s" : ""}</p>
          </div>
          <div className="rounded-2xl bg-surface-container-low p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant"><CalendarDays className="h-4 w-4" /> Rythme</p>
            <p className="mt-1 font-heading text-2xl font-bold">{course.sessions_per_week ?? "—"} / sem.</p>
            <p className="text-xs text-on-surface-variant">{course.session_duration_min ?? "—"} min par séance</p>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-primary" />
          <h2 className="font-heading text-xl font-semibold tracking-tight">Sections du cours</h2>
        </div>

        {sections.length === 0 ? (
          <p className="rounded-2xl bg-surface-container-low p-5 text-sm text-on-surface-variant">Aucune section enregistrée pour ce cours.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sections.map((section) => {
              const sectionTasks = tasks.filter((task) => task.section_id === section.id);
              const sectionDone = sectionTasks.filter((task) => task.status === "completed").length;
              const readTask = sectionTasks.find((task) => task.kind === "read" && task.status === "todo") ?? sectionTasks.find((task) => task.kind === "read");

              return (
                <article key={section.id} className="flex flex-col gap-4 rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">Section {section.position + 1}</p>
                      <h3 className="mt-1 font-heading text-lg font-semibold leading-snug">{section.title}</h3>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-container-high px-2.5 py-1 text-[11px] font-bold text-on-surface-variant">
                      {sectionDone}/{sectionTasks.length}
                    </span>
                  </div>
                  {section.content && <p className="text-sm leading-relaxed text-on-surface-variant">{excerpt(section.content)}</p>}
                  {readTask && (
                    <Link href={`/dashboard/session/${readTask.id}`} className="inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-primary-fixed px-3.5 text-sm font-bold text-primary">
                      <BookOpen className="h-4 w-4" /> {readTask.status === "completed" ? "Relire" : "Lire la section"}
                    </Link>
                  )}
                  <div className="flex flex-col gap-2">
                    {sectionTasks.map((task) => (
                      <CourseTaskRow key={task.id} task={task} />
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {generalTasks.length > 0 && (
        <section className="flex flex-col gap-3 rounded-3xl bg-surface-container-low p-4 md:p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-xl font-semibold tracking-tight">Révisions actives</h2>
          </div>
          <div className="flex flex-col gap-2">
            {generalTasks.map((task) => (
              <CourseTaskRow key={task.id} task={task} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
