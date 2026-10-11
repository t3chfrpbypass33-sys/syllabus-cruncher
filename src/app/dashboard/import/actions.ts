"use server";

import { revalidatePath } from "next/cache";
import { diffDays, todayInLibreville } from "@/lib/dates";
import { crunch, type CrunchWarning } from "@/lib/engine/crunch";
import { createClient } from "@/lib/supabase/server";

type Input = {
  title: string;
  rawContent: string;
  sessionMinutes: number;
  examDate: string;
  sessionsPerWeek: number;
};

export type CreateSyllabusResult =
  | { ok: true; syllabusId: string; taskCount: number; warnings: CrunchWarning[] }
  | { ok: false; error: string; code?: "QUOTA" | "DURATION" };

export async function createSyllabus(input: Input): Promise<CreateSyllabusResult> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { ok: false, error: "Session expirée. Reconnecte-toi." };

  const title = input.title.trim();
  const rawContent = input.rawContent.trim();
  const today = todayInLibreville();

  if (!title || title.length > 80) return { ok: false, error: "Le nom du cours doit faire 1 à 80 caractères." };
  if (rawContent.length < 200) return { ok: false, error: "Colle au moins 200 caractères de syllabus." };
  if (rawContent.length > 120_000) return { ok: false, error: "Le texte est trop long (120 000 caractères maximum)." };
  if (![15, 25, 30, 45, 60].includes(input.sessionMinutes)) return { ok: false, error: "Durée de session invalide." };
  if (!Number.isInteger(input.sessionsPerWeek) || input.sessionsPerWeek < 1 || input.sessionsPerWeek > 7) {
    return { ok: false, error: "Rythme hebdomadaire invalide." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.examDate)) return { ok: false, error: "Date d'examen invalide." };
  const daysLeft = diffDays(today, input.examDate);
  if (daysLeft < 1 || daysLeft > 400) {
    return { ok: false, error: "Choisis une date d'examen entre demain et dans 400 jours." };
  }

  let result;
  try {
    result = crunch({
      rawContent,
      sessionMinutes: input.sessionMinutes,
      examDate: input.examDate,
      sessionsPerWeek: input.sessionsPerWeek,
      today,
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Découpage impossible." };
  }

  // Les règles du plan (quota, durée Pro) sont vérifiées par la base elle-même.
  const { data: syllabus, error } = await supabase
    .from("syllabi")
    .insert({
      user_id: userId,
      title,
      raw_content: rawContent,
      session_duration_min: input.sessionMinutes,
      exam_date: input.examDate,
      sessions_per_week: input.sessionsPerWeek,
    })
    .select("id")
    .single();

  if (error || !syllabus) {
    const msg = error?.message ?? "";
    if (msg.includes("SYLLABUS_QUOTA_REACHED")) {
      return {
        ok: false,
        code: "QUOTA",
        error: "Tu as atteint la limite de syllabus actifs de ton plan. Archive-en un ou passe au Plan Pro.",
      };
    }
    if (msg.includes("SESSION_DURATION_PRO_ONLY")) {
      return { ok: false, code: "DURATION", error: "Les sessions de 45 et 60 min sont réservées au Plan Pro." };
    }
    return { ok: false, error: "Création impossible. Réessaie." };
  }

  const fail = async (): Promise<CreateSyllabusResult> => {
    await supabase.from("syllabi").delete().eq("id", syllabus.id); // on annule tout
    return { ok: false, error: "Création du planning impossible. Réessaie." };
  };

  // Sections (le texte de chaque partie du cours)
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
  if (sectionError || !sectionRows) return fail();

  const idByPosition = new Map<number, string>(
    sectionRows.map((r: { id: string; position: number }) => [r.position, r.id])
  );

  // Tâches, rattachées à leur section
  const { error: taskError } = await supabase.from("tasks").insert(
    result.tasks.map(({ section_index, ...t }) => ({
      ...t,
      syllabus_id: syllabus.id,
      section_id: section_index === null ? null : (idByPosition.get(section_index) ?? null),
    }))
  );
  if (taskError) return fail();

  revalidatePath("/dashboard", "layout");
  return { ok: true, syllabusId: syllabus.id, taskCount: result.tasks.length, warnings: result.warnings };
}