import { executeAiStructured } from "./provider";
import { FicheRevisionSchema, type FicheRevision } from "./types";

const SYSTEM_PROMPT = `Tu es un compilateur académique strict pour étudiants universitaires.
Tu dois extraire les éléments de cours UNIQUEMENT à partir du texte fourni.

RÈGLES IMPÉRATIVES :
- 0 hallucination : n'invente AUCUNE information extérieure.
- Si une notion n'a pas de définition explicite dans le texte, laisse la liste 'definitions' vide.
- Utilise les termes exacts de l'auteur.
- Ne formule aucune extrapolation ou interprétation personnelle.
- Tu dois impérativement générer un objet JSON valide conforme au schéma demandé.`;

export async function genererFicheDeRevision(params: {
  sectionTitre: string;
  sectionContenu: string;
}): Promise<FicheRevision> {
  const { sectionTitre, sectionContenu } = params;

  if (!sectionContenu || sectionContenu.trim().length < 15) {
    throw new Error("Cette section ne contient pas assez de texte (au moins 15 caractères requis).");
  }

  const prompt = `EXTRAIT DU COURS :
Titre de la section : ${sectionTitre}

Contenu textuel :
"""
${sectionContenu.slice(0, 12000)}
"""

Extrais la fiche de révision stricte en respectant scrupuleusement les règles et retourne les données au format JSON structuré.`;

  return executeAiStructured<FicheRevision>({
    systemPrompt: SYSTEM_PROMPT,
    prompt,
    schema: FicheRevisionSchema,
    temperature: 0.1,
  });
}
