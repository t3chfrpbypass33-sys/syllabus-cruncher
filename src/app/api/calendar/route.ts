import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function escapeIcs(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (profile.effectiveTier === "free") return NextResponse.json({ error: "Fonction réservée au plan Pro" }, { status: 403 });

  const supabase = await createClient();
  const { data: syllabi, error: syllabusError } = await supabase
    .from("syllabi")
    .select("id, title, exam_date")
    .eq("is_active", true);
  if (syllabusError) return NextResponse.json({ error: "Impossible de charger les cours" }, { status: 500 });
  const ids = (syllabi ?? []).map((s) => s.id);
  if (!ids.length) return NextResponse.json({ error: "Aucun cours actif à exporter" }, { status: 404 });

  const { data: tasks, error: taskError } = await supabase
    .from("tasks")
    .select("id, syllabus_id, title, scheduled_date, duration_min, status")
    .in("syllabus_id", ids)
    .order("scheduled_date", { ascending: true });
  if (taskError) return NextResponse.json({ error: "Impossible de charger le planning" }, { status: 500 });

  const titles = new Map((syllabi ?? []).map((s) => [s.id, s.title]));
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Syllabus Cruncher//Planning//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Syllabus Cruncher"];
  for (const task of tasks ?? []) {
    const date = String(task.scheduled_date ?? "").slice(0, 10);
    if (!validDate(date)) continue;
    const [y, m, d] = date.split("-");
    const start = `${y}${m}${d}`;
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const end = next.toISOString().slice(0, 10).replace(/-/g, "");
    const uid = `${task.id}@syllabus-cruncher`;
    const title = String(task.title ?? "Session de révision");
    const course = String(titles.get(task.syllabus_id) ?? "Cours");
    const description = `${course} · ${Number(task.duration_min) || 0} min · ${task.status === "completed" ? "Terminée" : "À faire"}`;
    lines.push("BEGIN:VEVENT", `UID:${escapeIcs(uid)}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${escapeIcs(title)}`, `DESCRIPTION:${escapeIcs(description)}`, "END:VEVENT");
  }
  for (const syllabus of syllabi ?? []) {
    const date = String(syllabus.exam_date ?? "").slice(0, 10);
    if (!validDate(date)) continue;
    const [y, m, d] = date.split("-");
    const start = `${y}${m}${d}`;
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    lines.push("BEGIN:VEVENT", `UID:exam-${escapeIcs(String(syllabus.id))}@syllabus-cruncher`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, "")}`, `SUMMARY:${escapeIcs(`Examen : ${String(syllabus.title ?? "Cours")}`)}`, "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  const body = lines.map((line) => line.length <= 75 ? line : line.match(/.{1,74}/g)?.join("\r\n ") ?? line).join("\r\n") + "\r\n";
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="syllabus-cruncher.ics"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
