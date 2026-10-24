import { Award, BookOpen, CalendarClock, CheckCircle2, Database, Target, TrendingUp } from "lucide-react";
import type { NotionARevoir, SpacedRepetitionStatus } from "@/lib/gamification";

export function SectionQuizProgress({
  attempts,
  bestPercentage,
  latestPercentage,
  scoreHistory,
  notionsARevoir,
  spacedRepetition,
  reminders = [],
  isMigrationPending = false,
}: {
  attempts: number;
  bestPercentage: number;
  latestPercentage: number | null;
  scoreHistory: number[];
  notionsARevoir: NotionARevoir[];
  spacedRepetition?: SpacedRepetitionStatus;
  reminders?: Array<{ concept: string; question: string; citation_exacte_cours: string; successive_successes: number; interval_days: number; due_date: string; mastered: boolean }>;
  isMigrationPending?: boolean;
}) {
  if (isMigrationPending) {
    return (
      <div className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
        <div className="flex items-start gap-2.5">
          <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold text-on-surface">Sauvegarde des scores et progression en attente</p>
            <p className="text-on-surface-variant leading-relaxed">
              La migration Supabase de progression v2 n&apos;est pas détectée ou une requête de suivi a échoué.
              Les scores et l&apos;XP ne peuvent donc pas être confirmés comme sauvegardés; les rappels espacés et le plafond anti-farming ne sont pas garantis tant que la migration n&apos;est pas exécutée et vérifiée.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (attempts === 0) return null;

  return (
    <div className="mt-3 space-y-2.5 rounded-2xl bg-primary/5 p-3 ring-1 ring-primary/10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-on-surface-variant">
        <span className="flex items-center gap-1">
          <Target className="h-3.5 w-3.5 text-primary" />
          {attempts} tentative{attempts > 1 ? "s" : ""}
        </span>
        <span className="flex items-center gap-1">
          <TrendingUp className="h-3.5 w-3.5 text-primary" />
          Meilleur score : {bestPercentage}%
        </span>
        {latestPercentage !== null && <span>Dernier : {latestPercentage}%</span>}

        {spacedRepetition && (
          <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold">
            {spacedRepetition.isMastered ? (
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <Award className="h-3.5 w-3.5" />
                Maîtrisé ({spacedRepetition.successiveSuccesses} succès d&apos;affilée)
              </span>
            ) : spacedRepetition.isDue ? (
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <CalendarClock className="h-3.5 w-3.5" />
                Rappel prévu aujourd&apos;hui ({spacedRepetition.stageLabel})
              </span>
            ) : (
              <span className="flex items-center gap-1 text-primary">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Prochain rappel dans {spacedRepetition.intervalDays}j ({spacedRepetition.stageLabel})
              </span>
            )}
          </span>
        )}
      </div>

      {scoreHistory.length > 1 && (
        <div className="border-t border-outline-variant/25 pt-2">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            Évolution des scores · ancien → récent
          </p>
          <div
            className="flex h-8 items-end gap-1"
            aria-label={`Évolution : ${scoreHistory.map((value) => `${value}%`).join(", ")}`}
          >
            {[...scoreHistory].reverse().map((value, index) => (
              <div
                key={`${index}-${value}`}
                className="min-w-2 flex-1 rounded-t bg-primary/70 transition-all hover:bg-primary"
                style={{ height: `${Math.max(6, value)}%` }}
                title={`${value}%`}
              />
            ))}
          </div>
        </div>
      )}

      {(reminders.length > 0 || notionsARevoir.length > 0) && (
        <div className="border-t border-outline-variant/25 pt-2">
          <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <BookOpen className="h-3.5 w-3.5" />
            Rappels de révision espacée
          </p>
          <ul className="space-y-1.5">
            {reminders.map((item) => (
              <li key={`${item.concept}-${item.due_date}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-container-low px-2.5 py-2 text-[11px]">
                <span className="min-w-0 flex-1">
                  <strong className="text-on-surface">{item.concept}</strong>
                  <span className="ml-1 text-on-surface-variant">{item.mastered ? `Maîtrisé · prochain rappel ${item.due_date}` : `J+${item.interval_days} · ${item.due_date}`}</span>
                </span>
                {!item.mastered && <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 font-bold text-amber-700 dark:text-amber-300">{item.successive_successes}/4 succès</span>}
                <span className="sr-only">{item.question}. Citation : {item.citation_exacte_cours}</span>
              </li>
            ))}
            {reminders.length === 0 && notionsARevoir.map((n) => (
              <li key={n.question} className="rounded-xl bg-amber-500/10 px-2.5 py-2 text-[11px] text-on-surface" title={`${n.question}\n\nCitation : "${n.citation_exacte_cours}"`}>
                <strong>{n.concept}</strong><span className="ml-1 text-on-surface-variant">· rappel à J+1</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
