"use server";

import { createClient } from "@/lib/supabase/server";
import { genererFicheDeRevision } from "@/lib/ai/generate-fiche";
import { genererQuizSection } from "@/lib/ai/generate-quiz";
import { approfondirConceptSurLeWeb } from "@/lib/ai/web-search-enrich";
import type { ApprofondissementWebResult, FicheRevision, QuizSection } from "@/lib/ai/types";

async function getOwnedSection(sectionId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Non connecté." as const };

  const { data: section, error } = await supabase
    .from("sections")
    .select("id, syllabus_id, title, content")
    .eq("id", sectionId)
    .single();

  if (error || !section) return { error: "Section introuvable." as const };

  const { data: syllabus, error: syllabusError } = await supabase
    .from("syllabi")
    .select("id")
    .eq("id", section.syllabus_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (syllabusError || !syllabus) return { error: "Accès refusé à cette section." as const };
  return { section };
}

export async function obtenirFicheSection(sectionId: string): Promise<{
  ok: boolean;
  fiche?: FicheRevision;
  error?: string;
}> {
  const owned = await getOwnedSection(sectionId);
  if (!owned.section) return { ok: false, error: owned.error };

  try {
    const fiche = await genererFicheDeRevision({
      sectionTitre: owned.section.title,
      sectionContenu: owned.section.content,
    });
    return { ok: true, fiche };
  } catch {
    return { ok: false, error: "La fiche n'a pas pu être générée. Réessaie plus tard." };
  }
}

export async function obtenirQuizSection(sectionId: string): Promise<{
  ok: boolean;
  quiz?: QuizSection;
  error?: string;
}> {
  const owned = await getOwnedSection(sectionId);
  if (!owned.section) return { ok: false, error: owned.error };

  try {
    const quiz = await genererQuizSection({
      sectionTitre: owned.section.title,
      sectionContenu: owned.section.content,
    });

    // Server-side guard: reject generated citations that are not literal substrings of the course.
    const normalizedCourse = owned.section.content.replace(/\s+/g, " ").trim();
    const safeQuestions = quiz.questions.filter((q) => {
      const quote = q.citation_exacte_cours.replace(/\s+/g, " ").trim();
      return quote.length >= 18 && normalizedCourse.includes(quote);
    });

    if (safeQuestions.length < 5) {
      return { ok: false, error: "Je n'ai pas pu vérifier cinq citations exactes pour ce cours. Réimporte le texte ou réessaie." };
    }

    return { ok: true, quiz: { ...quiz, questions: safeQuestions } };
  } catch {
    return { ok: false, error: "Le quiz n'a pas pu être généré. Réessaie plus tard." };
  }
}

export async function obtenirApprofondissementWeb(sectionId: string, concept: string): Promise<ApprofondissementWebResult> {
  const cleanConcept = concept.trim();
  if (!cleanConcept || cleanConcept.length > 160) {
    return { ok: false, concept: cleanConcept, synthese_web: "", sources: [], error: "Concept invalide." };
  }

  const owned = await getOwnedSection(sectionId);
  if (!owned.section) {
    return { ok: false, concept: cleanConcept, synthese_web: "", sources: [], error: owned.error };
  }

  return approfondirConceptSurLeWeb({
    concept: cleanConcept,
    coursContexte: `${owned.section.title}\n${owned.section.content}`,
  });
}
