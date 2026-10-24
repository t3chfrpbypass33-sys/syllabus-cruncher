import { BookOpen, Target, TrendingUp } from "lucide-react";
import type { NotionARevoir } from "@/lib/gamification";

export function SectionQuizProgress({ attempts, bestPercentage, latestPercentage, scoreHistory, notionsARevoir }: {
  attempts: number;
  bestPercentage: number;
  latestPercentage: number | null;
  scoreHistory: number[];
  notionsARevoir: NotionARevoir[];
}) {
  if (attempts === 0) return null;
  return <div className="mt-3 space-y-2 rounded-2xl bg-primary/5 p-3 ring-1 ring-primary/10">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-on-surface-variant">
      <span className="flex items-center gap-1"><Target className="h-3.5 w-3.5 text-primary" />{attempts} tentative{attempts > 1 ? "s" : ""}</span>
      <span className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-primary" />Meilleur score : {bestPercentage}%</span>
      {latestPercentage !== null && <span>Dernier : {latestPercentage}%</span>}
    </div>
    {scoreHistory.length > 1 && <div className="border-t border-outline-variant/25 pt-2">
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Évolution des scores · ancien → récent</p>
      <div className="flex h-8 items-end gap-1" aria-label={`Évolution : ${scoreHistory.map((value) => `${value}%`).join(", ")}`}>
        {[...scoreHistory].reverse().map((value, index) => <div key={`${index}-${value}`} className="min-w-2 flex-1 rounded-t bg-primary/70" style={{ height: `${Math.max(6, value)}%` }} title={`${value}%`} />)}
      </div>
    </div>}
    {notionsARevoir.length > 0 && <div className="border-t border-outline-variant/25 pt-2">
      <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300"><BookOpen className="h-3.5 w-3.5" />À revoir après le dernier quiz</p>
      <ul className="flex flex-wrap gap-1.5">{notionsARevoir.map((n) => <li key={n.question} className="rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-on-surface" title={n.question}>{n.concept}</li>)}</ul>
    </div>}
  </div>;
}
