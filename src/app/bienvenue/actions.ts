"use server";

import { revalidatePath } from "next/cache";
import { FILIERES, LEVELS } from "@/lib/profile-options";
import { createClient } from "@/lib/supabase/server";

type Input = { fullName: string; level: string | null; filiere: string | null; school: string };

export async function completeOnboarding(input: Input): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Session expirée. Reconnecte-toi." };

  const fullName = input.fullName.trim().slice(0, 80);
  const school = input.school.trim().slice(0, 80);
  const level = LEVELS.some((l) => l.value === input.level) ? input.level : null;
  const filiere = (FILIERES as readonly string[]).includes(input.filiere ?? "") ? input.filiere : null;

  const update: Record<string, unknown> = {
    level,
    filiere,
    school: school || null,
    onboarded_at: new Date().toISOString(),
  };
  if (fullName) update.full_name = fullName;

  const { error } = await supabase.from("profiles").update(update).eq("id", userId);
  if (error) return { error: "Enregistrement impossible. Réessaie." };

  revalidatePath("/dashboard", "layout");
  return {};
}