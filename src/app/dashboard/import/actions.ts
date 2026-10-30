"use server";

import { revalidatePath } from "next/cache";
import { diffDays, todayInLibreville } from "@/lib/dates";
import { crunch, type ClassifiedSectionInput, type CrunchWarning } from "@/lib/engine/crunch";
import type { Block } from "@/lib/extract/types";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

type Input = {
  title: string;
  rawContent: string;
  sessionMinutes: number;
  examDate: string;
  sessionsPerWeek: number;
  blocks?: Block[];
  classifiedSections?: ClassifiedSectionInput[];
};

export type CreateSyllabusResult =
  | { ok: true; syllabusId: string; taskCount: number; warnings: CrunchWarning[] }
  | { ok: false; error: string; code?: "QUOTA" | "DURATION" };

export async function createSyllabus(input: Input): Promise<CreateSyllabusResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const userId = user?.id;
  if (!userId) return { ok: false, error: "Session expirée. Reconnecte-toi." };

  const rawTitle = input.title.trim();
  const title = rawTitle.length > 80 ? rawTitle.slice(0, 80).trim() : rawTitle;
  const rawContent = input.rawContent.trim();
  const content = rawContent.length > 120_000 ? rawContent.slice(0, 120_000) : rawContent;
  const today = todayInLibreville();

  if (!title) return { ok: false, error: "Le nom du cours doit faire 1 à 80 caractères." };
  if (content.length < 200) return { ok: false, error: "Colle au moins 200 caractères de syllabus." };
  if (![15, 25, 30, 45, 60].includes(input.sessionMinutes)) return { ok: false, error: "Durée de session invalide." };
  if (!Number.isInteger(input.sessionsPerWeek) || input.sessionsPerWeek < 1 || input.sessionsPerWeek > 7) {
    return { ok: false, error: "Rythme hebdomadaire invalide." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.examDate)) return { ok: false, error: "Date d'examen invalide." };
  const daysLeft = diffDays(today, input.examDate);
  if (daysLeft < 1 || daysLeft > 400) {
    return { ok: false, error: "Choisis une date d'examen entre demain et dans 400 jours." };
  }

  // Vérification serveur du forfait de l'utilisateur
  const profile = await getCurrentProfile();
  const tier = profile?.effectiveTier ?? "free";

  if (input.sessionMinutes > 30 && tier === "free") {
    return {
      ok: false,
      code: "DURATION",
      error: "Les sessions de 45 et 60 min sont réservées au Plan Pro. Choisis 15, 25 ou 30 min ou passe au Plan Pro.",
    };
  }

  const maxSyllabi = tier === "premium" ? 1_000_000 : tier === "pro" ? 5 : 1;
  const { count: activeCount } = await supabase
    .from("syllabi")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_active", true);

  if ((activeCount ?? 0) >= maxSyllabi) {
    return {
      ok: false,
      code: "QUOTA",
      error: `Tu as atteint la limite de ${maxSyllabi} syllabus actif${maxSyllabi > 1 ? "s" : ""} de ton plan. Archive-en un ou passe à la formule supérieure.`,
    };
  }

  let result;
  try {
    result = crunch({
      rawContent: content,
      sessionMinutes: input.sessionMinutes,
      examDate: input.examDate,
      sessionsPerWeek: input.sessionsPerWeek,
      today,
      blocks: input.blocks,
      classifiedSections: input.classifiedSections,
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Découpage impossible." };
  }

  const { data: syllabus, error } = await supabase
    .from("syllabi")
    .insert({
      user_id: userId,
      title,
      raw_content: content,
      session_duration_min: input.sessionMinutes,
      exam_date: input.examDate,
      sessions_per_week: input.sessionsPerWeek,
    })
    .select("id")
    .single();

  if (error || !syllabus) {
    console.error("createSyllabus: insertion into syllabi failed", {
      error,
      userId,
      title,
      contentLen: content.length,
      sessionMinutes: input.sessionMinutes,
    });
    const fullError = [error?.message, error?.details, error?.hint, error?.code]
      .filter(Boolean)
      .join(" ");

    if (/quota/i.test(fullError) || fullError.includes("SYLLABUS_QUOTA_REACHED")) {
      return {
        ok: false,
        code: "QUOTA",
        error: "Tu as atteint la limite de syllabus actifs de ton plan. Archive-en un ou passe au Plan Pro.",
      };
    }
    if (/duration/i.test(fullError) || fullError.includes("SESSION_DURATION_PRO_ONLY")) {
      return {
        ok: false,
        code: "DURATION",
        error: "Les sessions de 45 et 60 min sont réservées au Plan Pro. Choisis 15, 25 ou 30 min ou passe au Plan Pro.",
      };
    }
    if (/policy|row-level security|permission/i.test(fullError)) {
      return {
        ok: false,
        error: "Session invalide ou autorisation refusée par la base de données. Déconnecte-toi puis reconnecte-toi.",
      };
    }
    return { ok: false, error: error?.message || "Création impossible. Réessaie." };
  }

  const fail = async (err?: unknown): Promise<CreateSyllabusResult> => {
    console.error("createSyllabus: failure saving sections/tasks", err);
    if (syllabus?.id) {
      await supabase.from("syllabi").delete().eq("id", syllabus.id);
    }
    const msg = (err as { message?: string })?.message;
    return { ok: false, error: msg ? `Création impossible : ${msg}` : "Création du planning impossible. Réessaie." };
  };

  const { data: sectionRows, error: sectionError } = await supabase
    .from("sections")
    .insert(
      result.sections.map((s) => ({
        syllabus_id: syllabus.id,
        position: s.position,
        title: s.title,
        content: s.content,
      }))
    )
    .select("id, position");
  if (sectionError || !sectionRows) return fail(sectionError);

  const idByPosition = new Map<number, string>(
    sectionRows.map((r: { id: string; position: number }) => [r.position, r.id])
  );

  const { error: taskError } = await supabase.from("tasks").insert(
    result.tasks.map(({ section_index, ...t }) => ({
      ...t,
      syllabus_id: syllabus.id,
      section_id: section_index === null ? null : (idByPosition.get(section_index) ?? null),
    }))
  );
  if (taskError) return fail(taskError);

  revalidatePath("/dashboard", "layout");
  return { ok: true, syllabusId: syllabus.id, taskCount: result.tasks.length, warnings: result.warnings };
}
