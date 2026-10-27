"use client";

import { Award, Target } from "lucide-react";
import type { NotionARevoir, SpacedRepetitionStatus } from "@/lib/gamification";

export function SectionQuizProgress({
  attempts,
  bestPercentage,
}: {
  attempts: number;
  bestPercentage: number;
  latestPercentage?: number | null;
  scoreHistory?: number[];
  notionsARevoir?: NotionARevoir[];
  spacedRepetition?: SpacedRepetitionStatus;
  reminders?: Array<unknown>;
  isMigrationPending?: boolean;
}) {
  if (attempts === 0) return null;

  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded-xl bg-surface-container-low px-3 py-1.5 text-xs">
      <span className="flex items-center gap-1.5 font-semibold text-primary">
        <Target className="h-3.5 w-3.5" />
        Meilleur score : {bestPercentage}%
      </span>
      <span className="text-[11px] text-on-surface-variant">
        ({attempts} essai{attempts > 1 ? "s" : ""})
      </span>
      {bestPercentage >= 80 && (
        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
          <Award className="h-3.5 w-3.5" /> Maîtrisé
        </span>
      )}
    </div>
  );
}
