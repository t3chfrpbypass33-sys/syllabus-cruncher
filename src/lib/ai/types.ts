import { z } from "zod";

export const FicheRevisionSchema = z.object({
  titre: z.string().describe("Titre exact ou sous-titre de la section traitée"),
  notions_cles: z.array(z.string()).describe("Termes techniques ou concepts mentionnés dans le cours"),
  definitions: z.array(
    z.object({
      terme: z.string(),
      definition: z.string().describe("Définition textuelle ou citation directe du cours"),
    })
  ),
  points_essentiels: z
    .array(z.string())
    .describe("Règles, mécanismes, dates, formules ou principes explicitement énoncés dans le texte"),
  questions_autoevaluation: z.array(
    z.object({
      question: z.string().describe("Question fermée vérifiant la mémorisation d'un fait du cours"),
      reponse: z.string().describe("Réponse exacte trouvée dans le texte"),
    })
  ),
});

export type FicheRevision = z.infer<typeof FicheRevisionSchema>;

export const WebSourceSchema = z.object({
  title: z.string(),
  url: z.string(),
  snippet: z.string(),
});

export const QuestionQcmSchema = z.object({
  id: z.string().describe("Identifiant unique de la question (ex: q1, q2)"),
  difficulte: z.enum(["facile", "standard", "difficile"]).default("standard").describe("Difficulté relative de la question, sans introduire de notions hors cours"),
  question: z.string().describe("Énoncé précis portant sur un point factuel du cours"),
  options: z.array(z.string()).length(4).describe("Exactement 4 choix possibles (1 bonne réponse et 3 distracteurs plausibles)"),
  reponse_correcte_index: z.number().int().min(0).max(3).describe("Index de 0 à 3 de la bonne réponse"),
  citation_exacte_cours: z.string().describe("Citation littérale issue mot pour mot du texte du cours qui prouve la réponse"),
  approfondissement: z.object({
    concept_cle: z.string().describe("Nom du concept ou principe testé"),
    explication_pedagogique: z.string().describe("Explication didactique du mécanisme sans hallucination"),
    pourquoi_piegeux: z.string().describe("Mise en garde sur les pièges courants des distracteurs"),
    source_cours_verifiable: z.string().describe("Repère textuel ou contexte vérifiable dans le support de cours"),
  }),
});

export const QuizSectionSchema = z.object({
  titre_section: z.string(),
  questions: z.array(QuestionQcmSchema).min(5).max(10),
});

export type QuestionQcm = z.infer<typeof QuestionQcmSchema>;
export type QuizSection = z.infer<typeof QuizSectionSchema>;
export type WebSource = z.infer<typeof WebSourceSchema>;

export type ApprofondissementWebResult = {
  ok: boolean;
  concept: string;
  synthese_web: string;
  sources: WebSource[];
  error?: string;
};
