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

  // 1. Vérification de l'utilisateur
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Non connecté." };

  // 2. Vérification du plan (accès Pro / Premium uniquement)
  const { data: profile } = await supabase
    .from("profiles")
    .select("tier")
    .eq("id", user.id)
    .single();

  if (!profile || profile.tier === "free") {
    return {
      ok: false,
      error: "La génération de fiches IA est réservée aux abonnés du Plan Pro.",
    };
  }

  // 3. Récupération de la section
  const { data: section, error: secError } = await supabase
    .from("sections")
    .select("id, title, content, fiche_cache")
    .eq("id", sectionId)
    .single();

  if (secError || !section) return { ok: false, error: "Section introuvable." };

  // 4. Si la fiche a déjà été générée, on la renvoie immédiatement (0 coût API)
  if (section.fiche_cache) {
    return { ok: true, fiche: section.fiche_cache as FicheRevision };
  }

  // 5. Génération stricte via l'IA
  try {
    const fiche = await genererFicheDeRevision({
      sectionTitre: section.title,
      sectionContenu: section.content,
    });

    // 6. Mise en cache dans la table sections (colonne jsonb 'fiche_cache')
    await supabase
      .from("sections")
      .update({ fiche_cache: fiche })
      .eq("id", section.id);

    return { ok: true, fiche };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erreur lors de la génération.",
    };
  }
}
