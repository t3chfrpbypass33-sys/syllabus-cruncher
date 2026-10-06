export type CrunchInput = {
  title: string;
  rawContent: string;
  sessionMinutes: number;
  examDate: string; // "YYYY-MM-DD"
  sessionsPerWeek: number;
};

/**
 * TODO Semaine 2 : parser le texte (regex ou Vercel AI SDK),
 * créer le syllabus + les tâches dans Supabase, retourner son id.
 */
export async function crunchSyllabus(input: CrunchInput): Promise<{ syllabusId: string }> {
  console.info("[crunch] demandé :", { ...input, rawContent: `${input.rawContent.length} caractères` });
  await new Promise((r) => setTimeout(r, 900));
  throw new Error("Le moteur d'analyse sera branché en Semaine 2. Tes réglages sont bien pris en compte.");
}