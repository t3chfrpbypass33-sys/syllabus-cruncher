"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setTaskStatus(taskId: string, completed: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      status: completed ? "completed" : "todo",
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq("id", taskId);
  if (error) return { error: "Enregistrement impossible. Réessaie." };
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function archiveSyllabus(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("syllabi").update({ is_active: false }).eq("id", id);
  if (error) return { error: "Archivage impossible. Réessaie." };
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function deleteSyllabus(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("syllabi").delete().eq("id", id);
  if (error) return { error: "Suppression impossible. Réessaie." };
  revalidatePath("/dashboard", "layout");
  return {};
}

export async function restoreSyllabus(id: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("syllabi").update({ is_active: true }).eq("id", id);
  if (error) {
    if (error.message.includes("SYLLABUS_QUOTA_REACHED")) {
      return { error: "Limite atteinte : archive un autre cours ou passe au Plan Pro." };
    }
    return { error: "Réactivation impossible. Réessaie." };
  }
  revalidatePath("/dashboard", "layout");
  return {};
}