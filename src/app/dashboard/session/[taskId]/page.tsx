import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SessionView } from "@/components/session/session-view";
import { splitInHalves } from "@/lib/reading";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Session d'étude — Syllabus Cruncher" };

type Sibling = {
  id: string;
  kind: string | null;
  scheduled_date: string;
  order_index: number;
  status: string;
};

export default async function SessionPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: task } = await supabase
    .from("tasks")
    .select("id, syllabus_id, section_id, kind, part, parts, duration_min, status, scheduled_date, order_index")
    .eq("id", taskId)
    .maybeSingle();

  if (!task) notFound();
  if (task.kind !== "read") {
    redirect(task.section_id
      ? `/dashboard/cours/${task.syllabus_id}#section-${task.section_id}`
      : `/dashboard/cours/${task.syllabus_id}#sections`);
  }
  if (!task.section_id) notFound();

  const [syllabusRes, sectionRes, siblingsRes] = await Promise.all([
    supabase.from("syllabi").select("title").eq("id", task.syllabus_id).maybeSingle(),
    supabase.from("sections").select("title, content").eq("id", task.section_id).maybeSingle(),
    supabase
      .from("tasks")
      .select("id, kind, scheduled_date, order_index, status")
      .eq("syllabus_id", task.syllabus_id),
  ]);
  if (!sectionRes.data) notFound();

  const siblings = ((siblingsRes.data ?? []) as Sibling[]).sort(
    (a, b) => a.scheduled_date.localeCompare(b.scheduled_date) || a.order_index - b.order_index
  );
  const sameDay = siblings.filter((s) => s.scheduled_date === task.scheduled_date);
  const position = Math.max(1, sameDay.findIndex((s) => s.id === task.id) + 1);
  const index = siblings.findIndex((s) => s.id === task.id);
  const nextRead = siblings.slice(index + 1).find((s) => s.kind === "read" && s.status === "todo");

  let content = sectionRes.data.content as string;
  if (task.parts === 2 && task.part) {
    const [first, second] = splitInHalves(content);
    content = task.part === 1 ? first : second;
  }

  return (
    <SessionView
      key={task.id}
      taskId={task.id}
      courseTitle={(syllabusRes.data?.title as string | undefined) ?? "Mon cours"}
      sectionTitle={sectionRes.data.title as string}
      content={content}
      part={task.part}
      parts={task.parts}
      minutes={task.duration_min}
      position={position}
      count={sameDay.length}
      alreadyDone={task.status === "completed"}
      nextReadId={nextRead?.id ?? null}
    />
  );
}