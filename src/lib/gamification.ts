export interface NotionARevoir {
  concept: string;
  question: string;
  citation_exacte_cours: string;
}

export type QuizDifficulty = "facile" | "standard" | "difficile";

export function calculateAnswerXp(correct: boolean, difficulty: QuizDifficulty = "standard"): number {
  if (!correct) return 0;
  return Math.round(10 * ({ facile: 0.8, standard: 1, difficile: 1.25 }[difficulty]));
}

/**
 * Calcul d'XP anti-farming :
 * - Base de participation : 5 XP (erreur non pénalisée)
 * - Questions correctes : 8 (facile), 10 (standard), 13 (difficile)
 * - Bonus de révision classique : +10% (max 10 XP)
 * - Plafonnement anti-farming selon le nombre de tentatives sur la même section le jour même (same-day attempts) :
 *   * 0 tentative précédente aujourd'hui : 100% de l'XP
 *   * 1 tentative précédente aujourd'hui : 100% de l'XP
 *   * 2 tentatives précédentes aujourd'hui : 50% de l'XP (arrondi supérieur, minimum 5 XP)
 *   * 3+ tentatives précédentes aujourd'hui : plancher garanti de 5 XP de participation, aucun gain supplémentaire
 * Ne retire jamais de points ni ne pénalise les erreurs.
 */
export function calculateQuizXp(
  answers: Array<{ correct: boolean; difficulty?: QuizDifficulty }>,
  isReview: boolean,
  sameDaySectionAttempts: number = 0,
): number {
  if (answers.length < 5 || answers.length > 10) return 0;
  const correctXp = answers.reduce((sum, answer) => sum + calculateAnswerXp(answer.correct, answer.difficulty), 0);
  const participationXp = 5;
  const reviewBonus = isReview ? Math.min(10, Math.ceil(correctXp * 0.1)) : 0;
  const rawXp = correctXp + participationXp + reviewBonus;

  if (sameDaySectionAttempts <= 1) {
    return rawXp;
  }
  if (sameDaySectionAttempts === 2) {
    return Math.max(5, Math.ceil(rawXp * 0.5));
  }
  // Plancher absolu bienveillant sans farming infini
  return 5;
}

/** Niveau 1 démarre à 0 XP, puis le seuil augmente de 100 XP par niveau. */
export function calculateXpLevel(totalXp: number) {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let nextLevelThreshold = 100;
  while (remaining >= nextLevelThreshold) {
    remaining -= nextLevelThreshold;
    level += 1;
    nextLevelThreshold = level * 100;
  }
  return {
    level,
    currentLevelXp: remaining,
    nextLevelThreshold,
    percentage: Math.min(100, Math.round((remaining / nextLevelThreshold) * 100)),
  };
}

export interface SpacedRepetitionStatus {
  intervalDays: number;
  stageLabel: string;
  isMastered: boolean;
  dueDate: string;
  isDue: boolean;
  successiveSuccesses: number;
}

export interface ReviewReminder {
  concept: string;
  question: string;
  citation_exacte_cours: string;
  success_streak: number;
  interval_days: number;
  due_date: string;
  status: "learning" | "mastered";
}

export function spacedRepetitionStage(streak: number) {
  if (streak >= 4) return { intervalDays: 30, stageLabel: "Maîtrisé", isMastered: true };
  if (streak === 3) return { intervalDays: 14, stageLabel: "Solide", isMastered: false };
  if (streak === 2) return { intervalDays: 7, stageLabel: "Bien engagé", isMastered: false };
  if (streak === 1) return { intervalDays: 3, stageLabel: "En acquisition", isMastered: false };
  return { intervalDays: 1, stageLabel: "À consolider", isMastered: false };
}

export function isReminderDue(dueDate: string, today: string): boolean {
  return dueDate <= today;
}

/** Daily section XP cap; reaching it can only stop new gains, never subtract existing XP. */
export function capSectionDailyXp(rawXp: number, alreadyEarnedToday: number, dailyCap = 100): number {
  return Math.max(0, Math.min(Math.floor(rawXp), dailyCap - Math.max(0, alreadyEarnedToday)));
}

export function calculateSpacedRepetition(
  submissions: Array<{ percentage: number; created_at: string }>,
  todayStr: string = new Date().toISOString().slice(0, 10),
): SpacedRepetitionStatus {
  const sorted = [...submissions].sort((a, b) => a.created_at.localeCompare(b.created_at));
  let consecutiveSuccesses = 0;
  for (const submission of sorted) {
    consecutiveSuccesses = submission.percentage >= 80 ? consecutiveSuccesses + 1 : 0;
  }
  const stage = spacedRepetitionStage(consecutiveSuccesses);
  const latestDay = sorted.length ? sorted[sorted.length - 1].created_at.slice(0, 10) : todayStr;
  const due = new Date(`${latestDay}T00:00:00Z`);
  due.setUTCDate(due.getUTCDate() + (sorted.length ? stage.intervalDays : 0));
  const dueDate = due.toISOString().slice(0, 10);
  return { ...stage, dueDate, isDue: dueDate <= todayStr, successiveSuccesses: consecutiveSuccesses };
}

export function sectionDailyXpCap(dailyCap = 100) {
  return dailyCap;
}
