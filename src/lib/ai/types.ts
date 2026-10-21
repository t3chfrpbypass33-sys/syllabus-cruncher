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
