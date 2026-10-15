import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, Upload } from "lucide-react";
import { SyllabusCard } from "@/components/dashboard/syllabus-card";
import { courseStats, nextHref, type TaskLite } from "@/lib/course-stats";
import { formatShortDate, todayInLibreville } from "@/lib/dates";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mes cours — Syllabus Cruncher" };

export default async function CoursPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const today = todayInLibreville();

  const { data } = await supabase
    .from("syllabi")
    .select("id, title, exam_date, is_active")
    .order("created_at", { ascending: false });

  const all = (data ?? []) as { id: string; title: string; exam_date: string | null; is_active: boolean }[];

  let tasks: TaskLite[] = [];
  if (all.length) {
    const { data: taskData } = await supabase
      .from("tasks")
      .select("id, syllabus_id, title, scheduled_date, duration_min, status, order_index, kind")
      .in(
        "syllabus_id",
        all.map((s) => s.id)
      );
    tasks = (taskData ?? []) as TaskLite[];
  }

  const withStats = all.map((s) => ({ ...s, ...courseStats(s.id, tasks, s.exam_date, today) }));
  const active = withStats.filter((s) => s.is_active);
  const archived = withStats.filter((s) => !s.is_active);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">Mes cours</h1>
          <p className="text-sm text-on-surface-variant">
            {active.length} cours actif{active.length > 1 ? "s" : ""}
            {archived.length > 0 && ` · ${archived.length} archivé${archived.length > 1 ? "s" : ""}`}
          </p>
        </div>
        <Link
          href="/dashboard/import"
          className="flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Ajouter un cours
        </Link>
      </div>

      {all.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-3xl bg-surface-container-low p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-highest text-primary">
            <Upload className="h-7 w-7" />
          </span>
          <h2 className="font-heading text-xl font-semibold">Ta bibliothèque est vide</h2>
          <p className="max-w-sm text-sm text-on-surface-variant">
            Colle le texte d&apos;un syllabus : ton plan de révision apparaîtra ici.
          </p>
        </div>
      )}

      {active.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-6">
          {active.map((c) => (
            <SyllabusCard
              key={c.id}
              id={c.id}
              title={c.title}
              total={c.total}
              done={c.done}
              next={c.next ? { title: c.next.title, minutes: c.next.duration_min, href: nextHref(c.next) } : null}
              examLabel={c.daysLeft !== null && c.daysLeft >= 0 ? `J-${c.daysLeft}` : null}
              examDateLabel={c.exam_date ? formatShortDate(c.exam_date) : null}
            />
          ))}
        </div>
      )}

      {archived.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-xl font-semibold tracking-tight">Archivés</h2>
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-6">
            {archived.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-3 rounded-3xl bg-surface-container-low p-4 ring-1 ring-outline-variant/30"
              >
                <div className="min-w-0">
                  <p className="truncate font-heading text-lg font-semibold">{c.title}</p>
                  <p className="text-xs text-on-surface-variant">
                    {c.done} / {c.total} tâches terminées
                  </p>
                </div>
                <span className="shrink-0 self-start rounded-full bg-surface-container-highest px-2.5 py-0.5 text-[11px] font-bold text-on-surface-variant">
                  Archivé
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}