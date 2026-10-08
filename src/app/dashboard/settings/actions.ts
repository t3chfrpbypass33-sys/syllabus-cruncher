"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Supprime le compte de l'utilisateur connecté (profil, syllabus et tâches suivent en cascade). */
export async function deleteAccount(): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return { error: "Session expirée. Reconnecte-toi." };

  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) return { error: "Suppression impossible. Contacte le support." };

  await supabase.auth.signOut();
  return {};
}