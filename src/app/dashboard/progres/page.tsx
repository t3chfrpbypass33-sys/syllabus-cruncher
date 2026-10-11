import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import {
  buildActivity,
  computeStreak,
  courseStats,
  type Completion,
  type TaskLite,
} from "@/lib/course-stats";
import { addDays, formatMinutes, toLibrevilleDate, todayInLibreville } from "@/lib/dates";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Progrès — Syllabus Cruncher" };

function Kpi({ value, label, className }: { value: string; label: string; className: string }) {
  return (
    <div className={`flex flex-col rounded-2xl px-4 py-4 ${className}`}>
      <span className="font-heading text-2xl font-bold">{value}</span>
      <span className="text-xs font-semibold opacity-80">{label}</span>
    </div>
  );
}

export default async function ProgresPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const today = todayInLibreville();

  const { data: syllabusData } = await supabase
    .from("syllabi")
    .select("id, title, exam_date")
    .eq("is_active", true)
    .order("created_at", { ascending: false });
  const syllabi = (syllabusData ?? []) as { id: string; title: string; exam_date: string | null }[];

  let tasks: TaskLite[] = [];
  if (syllabi.length) {
    const { data } = await supabase
      .from("tasks")
      .select("id, syllabus_id, title, scheduled_date, duration_min, status, order_index, kind")
      .in(
        "syllabus_id",
        syllabi.map((s) => s.id)
      );
    tasks = (data ?? []) as TaskLite[];
  }

  const { data: completionData } = await supabase
    .from("tasks")
    .select("completed_at, duration_min")
    .not("completed_at", "is", null)
    .limit(5000);
  const completions = (completionData ?? []) as Completion[];

  const streak = computeStreak(completions, today);
  const activity = buildActivity(completions, today, 14);
  const weekStart = addDays(today, -6);
  const week = completions.filter((c) => toLibrevilleDate(c.completed_at) >= weekStart);
  const weekMinutes = week.reduce((sum, c) => sum + c.duration_min, 0);
  const totalMinutes = completions.reduce((sum, c) => sum + c.duration_min, 0);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 md:gap-6">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Progrès</h1>
        <p className="text-sm text-on-surface-variant">Ce que tu as vraiment accompli, jour après jour.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi value={formatMinutes(weekMinutes)} label="Étudié cette semaine" className="bg-primary-fixed text-on-primary-fixed" />
        <Kpi value={String(week.length)} label="Tâches cette semaine" className="bg-tertiary-fixed text-on-tertiary-fixed" />
        <Kpi
          value={`${streak} jour${streak > 1 ? "s" : ""}`}
          label="Série active"
          className="bg-secondary-fixed text-on-secondary-fixed-variant"
        />
        <Kpi
          value={String(completions.length)}
          label={`Tâches terminées (${formatMinutes(totalMinutes)})`}
          className="bg-surface-container-high text-on-surface"
        />
      </div>

      <section className="rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-6">
        <h2 className="font-heading text-lg font-semibold">Activité des 14 derniers jours</h2>
        <p className="mb-3 text-xs text-on-surface-variant">Minutes étudiées par jour</p>
        <ActivityChart days={activity} />
      </section>

      <section className="rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-6">
        <h2 className="mb-3 font-heading text-lg font-semibold">Par cours</h2>
        {syllabi.length === 0 ? (
          <p className="text-sm text-on-surface-variant">
            Aucun cours actif.{" "}
            <Link href="/dashboard/import" className="font-semibold text-primary">
              Ajoute ton premier cours
            </Link>
            .
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {syllabi.map((s) => {
              const st = courseStats(s.id, tasks, s.exam_date, today);
              const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
              return (
                <li key={s.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-semibold">{s.title}</span>
                    <span className="shrink-0 text-xs font-semibold text-on-surface-variant">
                      {st.done} / {st.total} · {pct}%
                      {st.daysLeft !== null && st.daysLeft >= 0 ? ` · J-${st.daysLeft}` : ""}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                    <div className="h-full rounded-full bg-tertiary transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}