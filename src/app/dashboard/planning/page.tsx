import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FileUp } from "lucide-react";
import { PlanningView, type PlanSyllabus, type PlanTask } from "@/components/planning/planning-view";
import { todayInLibreville } from "@/lib/dates";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Planning — Syllabus Cruncher" };

export default async function PlanningPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const today = todayInLibreville();

  const { data: syllabusData } = await supabase
    .from("syllabi")
    .select("id, title, exam_date")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  const syllabi: PlanSyllabus[] = (syllabusData ?? []).map((s: { id: string; title: string; exam_date: string | null }) => ({
    id: s.id as string,
    title: s.title as string,
    examDate: (s.exam_date ?? null) as string | null,
  }));

  if (syllabi.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl bg-surface-container-low p-6 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-primary">
          <FileUp className="h-6 w-6" />
        </span>
        <h1 className="font-heading text-lg font-semibold">Pas encore de planning</h1>
        <p className="max-w-xs text-sm text-on-surface-variant">
          Importe un syllabus : ton planning de révision apparaîtra ici, jour par jour.
        </p>
        <Link
          href="/dashboard/import"
          className="mt-1 flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary shadow-md"
        >
          Importer un syllabus
        </Link>
      </div>
    );
  }

  const { data: taskData } = await supabase
    .from("tasks")
    .select("id, syllabus_id, section_id, title, scheduled_date, duration_min, status, order_index, kind")
    .in(
      "syllabus_id",
      syllabi.map((s) => s.id)
    );

  const tasks: PlanTask[] = (taskData ?? []).map((t: {
    id: string;
    syllabus_id: string;
    section_id: string | null;
    title: string;
    scheduled_date: string;
    duration_min: number;
    status: string;
    order_index: number;
    kind: string | null;
  }) => ({
    id: t.id as string,
    syllabusId: t.syllabus_id as string,
    sectionId: (t.section_id ?? null) as string | null,
    title: t.title as string,
    date: t.scheduled_date as string,
    minutes: t.duration_min as number,
    done: t.status === "completed",
    order: t.order_index as number,
    kind: (t.kind ?? null) as PlanTask["kind"],    
  }));

  return <PlanningView today={today} syllabi={syllabi} tasks={tasks} planId={profile.effectiveTier} />;
}