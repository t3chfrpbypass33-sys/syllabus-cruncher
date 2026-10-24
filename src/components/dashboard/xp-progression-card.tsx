import { Flame, Sparkles, Trophy } from "lucide-react";
import { calculateXpLevel } from "@/lib/gamification";

export function XpProgressionCard({ totalXp, streak, todayCompleted = false }: { totalXp: number; streak: number; todayCompleted?: boolean }) {
  const { level, currentLevelXp, nextLevelThreshold, percentage } = calculateXpLevel(totalXp);
  return <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-surface-container-low to-tertiary/10 p-5 ring-1 ring-outline-variant/30">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-on-primary"><Trophy className="h-6 w-6" /></div><div><div className="flex items-center gap-2"><span className="text-xs font-bold uppercase tracking-wider text-primary">Niveau {level}</span><span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">{totalXp} XP</span></div><p className="text-sm text-on-surface-variant">{nextLevelThreshold - currentLevelXp} XP pour le niveau {level + 1}</p></div></div>
      <div className="flex items-center gap-2 rounded-2xl bg-surface-container-highest/80 px-3 py-1.5 text-xs font-bold ring-1 ring-outline-variant/30"><Flame className={`h-4 w-4 ${streak > 0 ? "fill-amber-500 text-amber-500" : "text-on-surface-variant"}`} /><span>{streak} jour{streak > 1 ? "s" : ""} d&apos;affilée</span>{todayCompleted && <span className="inline-flex items-center gap-1 text-emerald-600"><Sparkles className="h-3 w-3" />Validé</span>}</div>
    </div>
    <div className="mt-4 space-y-1.5"><div className="flex justify-between text-[11px] font-medium text-on-surface-variant"><span>Progression du niveau</span><span>{currentLevelXp} / {nextLevelThreshold} XP ({percentage}%)</span></div><div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container-highest"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${percentage}%` }} /></div></div>
  </div>;
}
