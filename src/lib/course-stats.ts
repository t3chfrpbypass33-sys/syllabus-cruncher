import { addDays, diffDays, toLibrevilleDate, weekdayInitial } from "@/lib/dates";

export type TaskLite = {
  id: string;
  syllabus_id: string;
  title: string;
  scheduled_date: string;
  duration_min: number;
  status: "todo" | "completed";
  order_index: number;
  kind: "read" | "summary" | "review" | null;
};
export type Completion = { completed_at: string; duration_min: number };

export const byDate = (a: TaskLite, b: TaskLite) =>
  a.scheduled_date.localeCompare(b.scheduled_date) || a.order_index - b.order_index;

export function courseStats(syllabusId: string, tasks: TaskLite[], examDate: string | null, today: string) {
  const list = tasks.filter((t) => t.syllabus_id === syllabusId);
  const todo = list.filter((t) => t.status === "todo").sort(byDate);
  return {
    total: list.length,
    done: list.length - todo.length,
    next: todo[0] ?? null,
    nextRead: todo.find((t) => t.kind === "read") ?? null,
    remainingMinutes: todo.reduce((sum, t) => sum + t.duration_min, 0),
    daysLeft: examDate ? diffDays(today, examDate) : null,
  };
}

/** Où mène « Lancer » : la lecture si la prochaine tâche en est une, sinon le planning. */
export function nextHref(task: TaskLite | null): string {
  if (task && task.kind === "read") return `/dashboard/session/${task.id}`;
  return "/dashboard/planning";
}

export function buildActivity(completions: Completion[], today: string, n: number) {
  const byDay = new Map<string, number>();
  for (const c of completions) {
    const d = toLibrevilleDate(c.completed_at);
    byDay.set(d, (byDay.get(d) ?? 0) + c.duration_min);
  }
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - (n - 1));
    return { date, label: weekdayInitial(date), minutes: byDay.get(date) ?? 0, today: date === today };
  });
}

export function computeStreak(completions: Completion[], today: string): number {
  const days = new Set(completions.map((c) => toLibrevilleDate(c.completed_at)));
  let streak = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}