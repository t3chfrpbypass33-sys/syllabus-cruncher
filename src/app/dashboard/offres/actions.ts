// src/app/dashboard/offres/actions.ts
"use server";

import { createClient } from "@/lib/supabase/server";

export type PromoValidationResult = {
  valid: boolean;
  error?: string;
  code?: string;
  discountType?: "percentage" | "fixed";
  discountValue?: number;
};

export async function validatePromoCode(
  rawCode: string,
  targetPlan: "pro" | "premium"
): Promise<PromoValidationResult> {
  const code = rawCode.trim().toUpperCase().replace(/\s+/g, "");

  if (!code) {
    return { valid: false, error: "Veuillez saisir un code promo." };
  }

  const supabase = await createClient();

  const { data: promo, error } = await supabase
    .from("promo_codes")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (error || !promo) {
    return { valid: false, error: "Code promo inexistant ou invalide." };
  }

  // 1. Statut actif
  if (!promo.is_active) {
    return { valid: false, error: "Ce code promo n'est plus actif." };
  }

  // 2. Formule cible
  if (promo.target_plan !== "all" && promo.target_plan !== targetPlan) {
    return {
      valid: false,
      error: `Ce code n'est valable que pour l'offre ${promo.target_plan.toUpperCase()}.`,
    };
  }

  // 3. Expiration
  if (promo.expires_at && new Date(promo.expires_at).getTime() < Date.now()) {
    return { valid: false, error: "Ce code promo a expiré." };
  }

  // 4. Quota max
  if (promo.max_uses !== null && promo.uses_count >= promo.max_uses) {
    return { valid: false, error: "Ce code promo a atteint sa limite d'utilisation." };
  }

  return {
    valid: true,
    code: promo.code,
    discountType: promo.discount_type as "percentage" | "fixed",
    discountValue: Number(promo.discount_value),
  };
}
