"use server";

import { createClient } from "@/lib/supabase/server";
import { genererFicheDeRevision } from "@/lib/ai/generate-fiche";
import type { FicheRevision } from "@/lib/ai/types";

export async function obtenirFicheSection(sectionId: string): Promise<{
  ok: boolean;
  fiche?: FicheRevision;
  error?: string;
}> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Non connecté." };

  // Récupère la section
  const { data: section, error: secError } = await supabase
    .from("sections")
    .select("id, title, content")
    .eq("id", sectionId)
    .single();

  if (secError || !section) {
    return { ok: false, error: "Section introuvable." };
  }

  try {
    // Appel de notre fonction Groq
    const fiche = await genererFicheDeRevision({
      sectionTitre: section.title,
      sectionContenu: section.content,
    });

    return { ok: true, fiche };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erreur de génération.",
    };
  }
}
