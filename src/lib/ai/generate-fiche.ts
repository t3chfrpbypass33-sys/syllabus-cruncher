import { generateText, Output } from "ai";
import { groq } from "@ai-sdk/groq";
import { FicheRevisionSchema, type FicheRevision } from "./types";

const SYSTEM_PROMPT = `Tu es un compilateur académique strict pour étudiants universitaires.
Tu dois extraire les éléments de cours UNIQUEMENT à partir du texte fourni.

RÈGLES IMPÉRATIVES :
- 0 hallucination : n'invente AUCUNE information extérieure.
- Si une notion n'a pas de définition explicite dans le texte, laisse la liste 'definitions' vide.
- Utilise les termes exacts de l'auteur.
- Ne formule aucune extrapolation ou interprétation personnelle.`;

export async function genererFicheDeRevision(params: {
  sectionTitre: string;
  sectionContenu: string;
}): Promise<FicheRevision> {
  const { sectionTitre, sectionContenu } = params;

  if (!sectionContenu || sectionContenu.trim().length < 50) {
    throw new Error("Le contenu de la section est trop court pour générer une fiche.");
  }

  const { output } = await generateText({
    model: groq("openai/gpt-oss-120b"), // Modèle gratuit actif sur Groq
    output: Output.object({ schema: FicheRevisionSchema }),
    temperature: 0,
    system: SYSTEM_PROMPT,
    prompt: `EXTRAIT DU COURS :
Titre de la section : ${sectionTitre}

Contenu :
"""
${sectionContenu}
"""

Extrais la fiche de révision stricte en respectant scrupuleusement les règles.`,
  });

  if (!output) throw new Error("La génération structurée est vide.");
  return output;
}
