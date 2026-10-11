import { cn } from "@/lib/utils";

export type ActivityDay = { label: string; minutes: number; today: boolean };

export function ActivityChart({ days }: { days: ActivityDay[] }) {
  const max = Math.max(30, ...days.map((d) => d.minutes));
  const total = days.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <div
      role="img"
      aria-label={`Minutes étudiées sur les ${days.length} derniers jours : ${total} au total`}
      className="flex items-end gap-1.5"
    >
      {days.map((d, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
          <div className="flex h-20 w-full items-end">
            <div
              title={`${d.minutes} min`}
              className={cn(
                "w-full rounded-t-md transition-all duration-500",
                d.minutes === 0
                  ? "bg-surface-container-high"
                  : d.today
                    ? "bg-primary"
                    : "bg-primary-container/70"
              )}
              style={{ height: `${d.minutes === 0 ? 5 : Math.max(10, (d.minutes / max) * 100)}%` }}
            />
          </div>
          <span className={cn("text-[11px] font-bold", d.today ? "text-primary" : "text-on-surface-variant")}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}