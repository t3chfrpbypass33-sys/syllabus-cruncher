import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPlan, priceFor, type Billing, type PaidPlanId } from "@/lib/plans";

// Helper de nettoyage et validation strict pour Gabon Mobile Money
function formatMsisdnForSingpay(
  rawPhone: string,
  operator: "airtel" | "moov"
): { isValid: boolean; msisdn: string; error?: string } {
  if (!rawPhone) {
    return { isValid: false, msisdn: "", error: "Numéro de téléphone requis." };
  }

  // 1. Supprime tous les caractères non numériques
  let digits = rawPhone.replace(/\D/g, "");

  // 2. Retire le code pays 241 s'il est présent
  if (digits.startsWith("241")) {
    digits = digits.slice(3);
  }

  // 3. Normalise vers 9 chiffres (avec le 0 initial)
  // Si l'étudiant a tapé 8 chiffres (ex: 77244998 ou 66123456)
  if (digits.length === 8 && (digits.startsWith("7") || digits.startsWith("6"))) {
    digits = "0" + digits;
  }

  // 4. Contrôle de longueur
  if (digits.length !== 9) {
    return {
      isValid: false,
      msisdn: "",
      error: "Le numéro doit comporter 9 chiffres (ex: 077 24 49 98).",
    };
  }

  // 5. Vérification du préfixe selon l'opérateur
  const prefix = digits.slice(0, 3);
  const airtelPrefixes = ["074", "077", "076"];
  const moovPrefixes = ["065", "062", "066"];

  if (operator === "airtel" && !airtelPrefixes.includes(prefix)) {
    return {
      isValid: false,
      msisdn: "",
      error: `Préfixe ${prefix} non reconnu pour Airtel (attendu : 074, 077 ou 076).`,
    };
  }

  if (operator === "moov" && !moovPrefixes.includes(prefix)) {
    return {
      isValid: false,
      msisdn: "",
      error: `Préfixe ${prefix} non reconnu pour Moov (attendu : 065, 062 ou 066).`,
    };
  }

  // SingPay accepte le format national nettoyé à 9 chiffres ("077244998")
  return { isValid: true, msisdn: digits };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const body = await request.json();
    const { planId, billing, operator, phone, promoCode } = body as {
      planId: PaidPlanId;
      billing: Billing;
      operator: "airtel" | "moov";
      phone: string;
      promoCode?: string;
    };

    if (!planId || !billing || !operator || !phone) {
      return NextResponse.json(
        { error: "Champs obligatoires manquants" },
        { status: 400 }
      );
    }

    // Validation et nettoyage du numéro Mobile Money
    const phoneCheck = formatMsisdnForSingpay(phone, operator);
    if (!phoneCheck.isValid) {
      return NextResponse.json({ error: phoneCheck.error }, { status: 400 });
    }
    const cleanPhone = phoneCheck.msisdn;

    const admin = createAdminClient();

    // 1. Calcul du prix de base
    const basePlan = getPlan(planId);
    let expectedPrice = priceFor(basePlan, billing).total;

    // Lecture du prix dynamique (supporte id/price ainsi que plan_id/price_monthly)
    const { data: config } = await admin
      .from("plans_config")
      .select("*")
      .or(`id.eq.${planId},plan_id.eq.${planId}`)
      .maybeSingle();

    if (config) {
      if (typeof config.price === "number") {
        expectedPrice =
          billing === "annual"
            ? Math.round(config.price * 12 * 0.8)
            : config.price;
      } else if (billing === "annual" && typeof config.price_annual === "number") {
        expectedPrice = config.price_annual;
      } else if (typeof config.price_monthly === "number") {
        expectedPrice = config.price_monthly;
      }
    }

    // 2. Vérification stricte du code promo
    let discountAmount = 0;
    let validPromoId: string | null = null;

    if (promoCode) {
      const { data: promo } = await admin
        .from("promo_codes")
        .select("*")
        .eq("code", promoCode.toUpperCase())
        .eq("is_active", true)
        .maybeSingle();

      if (promo) {
        validPromoId = promo.id;
        if (promo.discount_type === "percentage") {
          discountAmount = Math.round(
            (expectedPrice * promo.discount_value) / 100
          );
        } else {
          discountAmount = promo.discount_value;
        }
      }
    }

    const finalAmount = Math.max(0, expectedPrice - discountAmount);
    const reference = `SC-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 7)
      .toUpperCase()}`;

    // =========================================================================
    // CAS PARTICULIER : RÉDUCTION 100% (MONTANT = 0 FCFA)
    // =========================================================================
    if (finalAmount === 0) {
      const { error: freePayError } = await admin.from("payments").insert({
        user_id: user.id,
        reference,
        plan: planId,
        plan_id: planId,
        billing_cycle: billing,
        provider: "singpay",
        billing,
        amount: 0,
        currency: "XAF",
        operator,
        phone: cleanPhone,
        promo_code: promoCode || null,
        discount_amount: expectedPrice,
        status: "success",
        singpay_result: "100% Discount Promo",
      });

      if (freePayError) {
        console.error(
          "[payments/singpay] Erreur Supabase (freePayError) :",
          freePayError
        );
        return NextResponse.json(
          { error: `Erreur base de données : ${freePayError.message}` },
          { status: 500 }
        );
      }

      await admin
        .from("profiles")
        .update({
          tier: planId,
        })
        .eq("id", user.id);

      if (validPromoId) {
        const { data: p } = await admin
          .from("promo_codes")
          .select("uses_count")
          .eq("id", validPromoId)
          .single();
        await admin
          .from("promo_codes")
          .update({ uses_count: (p?.uses_count || 0) + 1 })
          .eq("id", validPromoId);
      }

      return NextResponse.json({
        success: true,
        freeUpgrade: true,
        reference,
      });
    }

    // =========================================================================
    // CAS STANDARD : PAIEMENT NORMAL VIA SINGPAY (Push USSD)
    // =========================================================================
    const { error: dbError } = await admin.from("payments").insert({
      user_id: user.id,
      reference,
      plan: planId,
      plan_id: planId,
      billing_cycle: billing,
      provider: "singpay",
      billing,
      amount: finalAmount,
      currency: "XAF",
      operator,
      phone: cleanPhone,
      promo_code: promoCode || null,
      discount_amount: discountAmount,
      status: "pending",
    });

    if (dbError) {
      console.error(
        "[payments/singpay] Erreur Supabase lors de l'insertion :",
        dbError
      );
      return NextResponse.json(
        { error: `Erreur insertion Supabase : ${dbError.message}` },
        { status: 500 }
      );
    }

    const baseUrl =
      process.env.SINGPAY_BASE_URL || "https://gateway.singpay.ga/v1";
    const clientId = process.env.SINGPAY_CLIENT_ID;
    const clientSecret = process.env.SINGPAY_CLIENT_SECRET;
    const wallet = process.env.SINGPAY_WALLET;

    if (!clientId || !clientSecret || !wallet) {
      return NextResponse.json(
        { error: "Identifiants SingPay non configurés sur le serveur." },
        { status: 500 }
      );
    }

    // 74 = Airtel Money Gabon, 62 = Moov Money Gabon
    const operatorEndpoint = operator === "airtel" ? "74" : "62";

    const singpayResponse = await fetch(
      `${baseUrl}/${operatorEndpoint}/paiement`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": clientId,
          "x-client-secret": clientSecret,
          "x-wallet": wallet,
        },
        body: JSON.stringify({
          amount: finalAmount,
          reference,
          client_msisdn: cleanPhone,
          portefeuille: wallet,
        }),
      }
    );

    const singpayData = await singpayResponse.json();

    if (!singpayResponse.ok) {
      console.error("[payments/singpay] Erreur API SingPay :", singpayData);
      await admin
        .from("payments")
        .update({ status: "failed", raw_response: singpayData })
        .eq("reference", reference);

      return NextResponse.json(
        {
          error:
            singpayData.message ||
            singpayData.error ||
            "Erreur auprès de l'opérateur Mobile Money.",
        },
        { status: 400 }
      );
    }

    const singpayId = singpayData?.transaction?.id || singpayData?.id;
    if (singpayId) {
      await admin
        .from("payments")
        .update({
          singpay_id: String(singpayId),
          raw_response: singpayData,
        })
        .eq("reference", reference);
    }

    return NextResponse.json({
      success: true,
      reference,
      singpayId,
    });
  } catch (err) {
    console.error("[payments/singpay] Exception :", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Erreur serveur interne",
      },
      { status: 500 }
    );
  }
}
