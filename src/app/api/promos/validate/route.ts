import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const { code, planId, amount } = await request.json();

    if (!code) {
      return NextResponse.json({ error: "Code requis" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: promo, error } = await admin
      .from("promo_codes")
      .select("*")
      .eq("code", code.trim().toUpperCase())
      .eq("is_active", true)
      .maybeSingle();

    if (error || !promo) {
      return NextResponse.json({ error: "Ce code promo n'existe pas ou n'est plus actif." }, { status: 404 });
    }

    // Vérification de la date d'expiration
    if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
      return NextResponse.json({ error: "Ce code promo a expiré." }, { status: 400 });
    }

    // Vérification du quota d'utilisation
    if (promo.max_uses && promo.uses_count >= promo.max_uses) {
      return NextResponse.json({ error: "Ce code promo a atteint sa limite d'utilisation." }, { status: 400 });
    }

    // Vérification de la formule cible (si restreinte à Pro ou Premium)
    if (promo.plan_id && promo.plan_id !== planId) {
      return NextResponse.json({ error: `Ce code est réservé au forfait ${promo.plan_id.toUpperCase()}.` }, { status: 400 });
    }

    // Calcul de l'économie
    let amountSaved = 0;
    if (promo.discount_type === "percentage") {
      amountSaved = Math.round((amount * promo.discount_value) / 100);
    } else {
      amountSaved = Math.min(amount, promo.discount_value);
    }

    return NextResponse.json({
      code: promo.code,
      discountType: promo.discount_type,
      discountValue: promo.discount_value,
      amountSaved,
    });
  } catch (err) {
    return NextResponse.json({ error: "Erreur lors de la validation du code." }, { status: 500 });
  }
}
