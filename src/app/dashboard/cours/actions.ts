"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasExactCourseCitation } from "@/lib/ai/quiz-integrity";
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
  sessionId?: string;
  error?: string;
}> {
  const owned = await getOwnedSection(sectionId);
  if (!owned.section) return { ok: false, error: owned.error };

  try {
    const quiz = await genererQuizSection({
      sectionTitre: owned.section.title,
      sectionContenu: owned.section.content,
    });

    // Server-side guard: only questions with exact citations survive.
    const safeQuestions = quiz.questions.filter((q) => hasExactCourseCitation(q, owned.section.content));

    if (safeQuestions.length < 5) {
      return { ok: false, error: "Je n'ai pas pu vérifier cinq citations exactes pour ce cours. Réimporte le texte ou réessaie." };
    }

    const safeQuiz = { ...quiz, questions: safeQuestions };
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) return { ok: false, error: "Non connecté." };
    const admin = createAdminClient();
    const { data: session, error: sessionError } = await admin.from("quiz_sessions").insert({
      user_id: user.id,
      section_id: owned.section.id,
      quiz: safeQuiz,
    }).select("id").single();
    if (sessionError || !session) {
      console.error("Quiz session creation failed", sessionError?.message);
      return { ok: false, error: "Impossible d'enregistrer cette session. Réessaie." };
    }
    return { ok: true, quiz: safeQuiz, sessionId: session.id };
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


export async function enregistrerResultatQuiz(input: { sessionId: string; answers: number[] }): Promise<{
  ok: boolean;
  score?: number;
  total?: number;
  percentage?: number;
  xp_earned?: number;
  total_xp?: number;
  streak?: number;
  notions_a_revoir?: Array<{ concept: string; question: string; citation_exacte_cours: string }>;
  error?: string;
}> {
  if (!input.sessionId || !Array.isArray(input.answers) || input.answers.length < 5 || input.answers.length > 10 || input.answers.some((answer) => !Number.isInteger(answer) || answer < 0 || answer > 3)) {
    return { ok: false, error: "Réponses invalides." };
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Non connecté." };
  const admin = createAdminClient();
  const { data: session, error: readError } = await admin.from("quiz_sessions")
    .select("id, user_id, quiz").eq("id", input.sessionId).eq("user_id", user.id).maybeSingle();
  if (readError || !session || !session.quiz || !Array.isArray(session.quiz.questions)) {
    return { ok: false, error: "Session de quiz introuvable." };
  }
  const questions = session.quiz.questions as Array<{ options: string[]; reponse_correcte_index: number; difficulte?: "facile" | "standard" | "difficile"; approfondissement?: { concept_cle?: string }; question: string; citation_exacte_cours: string }>;
  if (questions.length !== input.answers.length || questions.some((q, i) => !Array.isArray(q.options) || q.options.length !== 4 || q.reponse_correcte_index !== input.answers[i] && (input.answers[i] < 0 || input.answers[i] > 3))) {
    return { ok: false, error: "Réponses incompatibles avec le quiz." };
  }
  const notions = questions.flatMap((q, i) => input.answers[i] === q.reponse_correcte_index ? [] : [{
    concept: q.approfondissement?.concept_cle || "Notion à revoir",
    question: q.question,
    citation_exacte_cours: q.citation_exacte_cours,
  }]);
  const { data, error } = await admin.rpc("record_quiz_completion", {
    p_user_id: user.id,
    p_session_id: input.sessionId,
    p_answers: input.answers,
    p_notions: notions,
  });
  if (error) {
    console.error("Quiz result persistence failed", error.message);
    return { ok: false, error: "Le résultat n'a pas pu être enregistré. Réessaie." };
  }
  const result = data as { success?: boolean; error?: string; score?: number; total?: number; percentage?: number; xp_earned?: number; total_xp?: number; streak?: number };
  if (!result?.success) return { ok: false, error: result?.error === "already_completed" ? "Ce quiz a déjà été enregistré." : "Le résultat n'a pas pu être enregistré." };
  return { ok: true, score: result.score, total: result.total, percentage: result.percentage, xp_earned: result.xp_earned, total_xp: result.total_xp, streak: result.streak, notions_a_revoir: notions };
}
