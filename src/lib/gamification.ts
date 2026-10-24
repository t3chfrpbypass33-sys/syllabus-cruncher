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

export function calculateQuizXp(
  answers: Array<{ correct: boolean; difficulty?: QuizDifficulty }>,
  isReview: boolean,
): number {
  if (answers.length < 5 || answers.length > 10) return 0;
  const correctXp = answers.reduce((sum, answer) => sum + calculateAnswerXp(answer.correct, answer.difficulty), 0);
  // Everyone gets participation XP. Incorrect answers never subtract XP.
  // Repeating a section quiz gets a modest revision bonus, capped to avoid farming.
  const participationXp = 5;
  const reviewBonus = isReview ? Math.min(10, Math.ceil(correctXp * 0.1)) : 0;
  return correctXp + participationXp + reviewBonus;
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
