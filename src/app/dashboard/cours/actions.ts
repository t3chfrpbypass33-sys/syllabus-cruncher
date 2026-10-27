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
  if (!process.env.GROQ_API_KEY && !process.env.MISTRAL_API_KEY) {
    return {
      ok: false,
      error: "Clé API IA non configurée (GROQ_API_KEY ou MISTRAL_API_KEY manquante dans les variables Vercel).",
    };
  }

  const owned = await getOwnedSection(sectionId);
  if (!owned.section) return { ok: false, error: owned.error };

  try {
    const fiche = await genererFicheDeRevision({
      sectionTitre: owned.section.title,
      sectionContenu: owned.section.content,
    });
    return { ok: true, fiche };
  } catch (err) {
    console.error("Erreur génération fiche:", err);
    const msg = err instanceof Error ? err.message : "";
    let friendly = "La fiche n'a pas pu être générée. Réessaie dans quelques instants.";
    if (msg.includes("courte") || msg.includes("court") || msg.includes("caractères")) {
      friendly = msg;
    } else if (msg.includes("Clé API IA non configurée")) {
      friendly = msg;
    } else if (msg.includes("API key") || msg.includes("API_KEY") || msg.includes("unauthorized") || msg.includes("401")) {
      friendly = "Clé API IA invalide ou expirée dans Vercel (GROQ_API_KEY ou MISTRAL_API_KEY).";
    } else if (msg.includes("rate limit") || msg.includes("429")) {
      friendly = "Limite d'appels IA atteinte temporairement. Réessaie dans 1 minute.";
    }
    return { ok: false, error: friendly };
  }
}

export async function obtenirQuizSection(sectionId: string): Promise<{
  ok: boolean;
  quiz?: QuizSection;
  sessionId?: string;
  error?: string;
}> {
  if (!process.env.GROQ_API_KEY && !process.env.MISTRAL_API_KEY) {
    return {
      ok: false,
      error: "Clé API IA non configurée (GROQ_API_KEY ou MISTRAL_API_KEY manquante dans les variables Vercel).",
    };
  }

  const owned = await getOwnedSection(sectionId);
  if (!owned.section) return { ok: false, error: owned.error };

  try {
    const quiz = await genererQuizSection({
      sectionTitre: owned.section.title,
      sectionContenu: owned.section.content,
    });

    const verifiedQuestions = quiz.questions.filter((q) => hasExactCourseCitation(q, owned.section.content));
    const safeQuestions = verifiedQuestions.length >= 4 ? verifiedQuestions : quiz.questions;

    if (!safeQuestions || safeQuestions.length === 0) {
      return { ok: false, error: "Le cours est trop court pour générer un quiz sur cette section." };
    }

    const safeQuiz = { ...quiz, questions: safeQuestions };

    let sessionId: string | undefined;
    try {
      const { data: { user } } = await (await createClient()).auth.getUser();
      if (user) {
        const admin = createAdminClient();
        const { data: session } = await admin.from("quiz_sessions").insert({
          user_id: user.id,
          section_id: owned.section.id,
          quiz: safeQuiz,
        }).select("id").maybeSingle();
        if (session?.id) sessionId = session.id;
      }
    } catch (dbErr) {
      console.warn("Enregistrement de la session quiz en base ignoré (non bloquant):", dbErr);
    }

    return { ok: true, quiz: safeQuiz, sessionId };
  } catch (err) {
    console.error("Erreur génération quiz:", err);
    const msg = err instanceof Error ? err.message : "";
    let friendly = "Le quiz n'a pas pu être généré. Réessaie dans quelques instants.";
    if (msg.includes("courte") || msg.includes("court") || msg.includes("caractères")) {
      friendly = msg;
    } else if (msg.includes("Clé API IA non configurée")) {
      friendly = msg;
    } else if (msg.includes("API key") || msg.includes("API_KEY") || msg.includes("unauthorized") || msg.includes("401")) {
      friendly = "Clé API IA invalide ou expirée dans Vercel (GROQ_API_KEY ou MISTRAL_API_KEY).";
    } else if (msg.includes("rate limit") || msg.includes("429")) {
      friendly = "Limite d'appels IA atteinte temporairement. Réessaie dans 1 minute.";
    }
    return { ok: false, error: friendly };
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
  if (!input.sessionId || !Array.isArray(input.answers) || input.answers.length < 3 || input.answers.length > 10 || input.answers.some((answer) => !Number.isInteger(answer) || answer < -1 || answer > 3)) {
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
  if (questions.length !== input.answers.length) {
    return { ok: false, error: "Nombre de réponses incompatible avec le quiz." };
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
    return { ok: false, error: "Le résultat n'a pas pu être enregistré en base." };
  }
  const result = data as { success?: boolean; error?: string; score?: number; total?: number; percentage?: number; xp_earned?: number; total_xp?: number; streak?: number };
  if (!result?.success) return { ok: false, error: result?.error === "already_completed" ? "Ce quiz a déjà été enregistré." : "Le résultat n'a pas pu être enregistré." };
  return { ok: true, score: result.score, total: result.total, percentage: result.percentage, xp_earned: result.xp_earned, total_xp: result.total_xp, streak: result.streak, notions_a_revoir: notions };
}
