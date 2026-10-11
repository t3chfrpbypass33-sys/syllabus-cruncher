import { ActivityChart, type ActivityDay } from "@/components/dashboard/activity-chart";
import { formatMinutes } from "@/lib/dates";

function Tile({ value, label, className }: { value: string; label: string; className: string }) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl px-2 py-3 text-center md:flex-row md:justify-between md:px-4 lg:flex-col lg:justify-center lg:px-2 ${className}`}
    >
      <span className="font-heading text-xl font-bold">{value}</span>
      <span className="text-[11px] font-semibold opacity-80">{label}</span>
    </div>
  );
}

export function WeekSummary({
  title,
  subtitle,
  minutes,
  tasks,
  streak,
  days,
}: {
  title: string;
  subtitle: string;
  minutes: number;
  tasks: number;
  streak: number;
  days: ActivityDay[];
}) {
  return (
    <section className="rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold">{title}</h2>
        <span className="text-xs font-semibold text-on-surface-variant">{subtitle}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-1 lg:grid-cols-3">
        <Tile value={formatMinutes(minutes)} label="Étudié" className="bg-primary-fixed text-on-primary-fixed" />
        <Tile value={String(tasks)} label="Tâches faites" className="bg-tertiary-fixed text-on-tertiary-fixed" />
        <Tile
          value={`${streak} j`}
          label="Série"
          className="bg-secondary-fixed text-on-secondary-fixed-variant"
        />
      </div>
      <p className="mt-4 text-xs font-semibold text-on-surface-variant">Activité quotidienne (min étudiées)</p>
      <div className="mt-2">
        <ActivityChart days={days} />
      </div>
    </section>
  );
}