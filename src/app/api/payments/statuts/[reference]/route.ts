import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ reference: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const { reference } = await params;

    if (!reference) {
      return NextResponse.json({ error: "Référence requise" }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    const admin = createAdminClient();

    // 1. Récupérer la transaction en base
    const { data: payment, error: fetchErr } = await admin
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (fetchErr || !payment) {
      return NextResponse.json({ error: "Transaction introuvable" }, { status: 404 });
    }

    // Contrôle d'accès : seul le propriétaire de la transaction peut interroger son statut
    if (payment.user_id !== user.id) {
      return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    }

    // Si la transaction est déjà terminée, on renvoie directement son état
    if (payment.status === "success" || payment.status === "failed") {
      return NextResponse.json({
        status: payment.status,
        plan: payment.plan || payment.plan_id,
        updated: false,
      });
    }

    // 2. Si encore pending et qu'on a un identifiant SingPay, on interroge l'API SingPay
    const singpayId = payment.singpay_id;
    if (!singpayId) {
      return NextResponse.json({ status: payment.status });
    }

    const baseUrl = process.env.SINGPAY_BASE_URL || "https://gateway.singpay.ga/v1";
    const clientId = process.env.SINGPAY_CLIENT_ID;
    const clientSecret = process.env.SINGPAY_CLIENT_SECRET;
    const wallet = process.env.SINGPAY_WALLET;

    if (!clientId || !clientSecret || !wallet) {
      return NextResponse.json({ status: payment.status });
    }

    // Appel du endpoint de statut SingPay
    const res = await fetch(`${baseUrl}/transaction/api/status/${singpayId}`, {
      method: "GET",
      headers: {
        "x-client-id": clientId,
        "x-client-secret": clientSecret,
        "x-wallet": wallet,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json({ status: payment.status });
    }

    const data = await res.json();
    const rawStatus = (
      data?.transaction?.status ||
      data?.status ||
      ""
    ).toLowerCase();

    // Mapping des statuts SingPay
    const isSuccess =
      rawStatus === "success" ||
      rawStatus === "completed" ||
      rawStatus === "successful";

    const isFailed =
      rawStatus === "failed" ||
      rawStatus === "rejected" ||
      rawStatus === "canceled" ||
      rawStatus === "cancelled" ||
      rawStatus === "expired";

    // 3. Si SUCCÈS : on valide le paiement et on active le forfait
    if (isSuccess) {
      await admin
        .from("payments")
        .update({
          status: "success",
          singpay_result: JSON.stringify(data),
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      // Calcul de la date d'expiration
      const expiresAt = new Date();
      if (payment.billing === "annual" || payment.billing === "year") {
        expiresAt.setFullYear(expiresAt.getFullYear() + 1);
      } else {
        expiresAt.setMonth(expiresAt.getMonth() + 1);
      }

      const targetTier = payment.plan || payment.plan_id || "pro";
      await admin
        .from("profiles")
        .update({
          tier: targetTier,
          plan_expires_at: expiresAt.toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", payment.user_id);

      return NextResponse.json({ status: "success", plan: targetTier, updated: true });
    }

    // 4. Si ÉCHEC (mauvais PIN, solde insuffisant, annulation)
    if (isFailed) {
      await admin
        .from("payments")
        .update({
          status: "failed",
          singpay_result: JSON.stringify(data),
          updated_at: new Date().toISOString(),
        })
        .eq("reference", reference);

      return NextResponse.json({
        status: "failed",
        reason: data?.message || "Paiement refusé ou annulé.",
        updated: true,
      });
    }

    return NextResponse.json({ status: "pending" });
  } catch {
    console.error("[statuts/reference] Erreur interne lors de la vérification");
    return NextResponse.json(
      { error: "Erreur lors de la vérification du statut" },
      { status: 500 }
    );
  }
}
