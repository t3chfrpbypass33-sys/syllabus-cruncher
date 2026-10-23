import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  terminalPaymentStatus,
  verifiedTransactionSummary,
  verifySingPayById,
} from "@/lib/payments/singpay-verification";

interface RouteParams {
  params: Promise<{ reference: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { reference } = await params;
    if (!reference || reference.length > 160) {
      return NextResponse.json({ error: "Référence invalide" }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

    const admin = createAdminClient();
    const { data: payment, error } = await admin
      .from("payments")
      .select("reference, user_id, plan, plan_id, amount, status, singpay_id")
      .eq("reference", reference)
      .maybeSingle();

    if (error) {
      console.error("[payments/status] Erreur de lecture de commande");
      return NextResponse.json({ error: "Statut indisponible" }, { status: 500 });
    }
    if (!payment) return NextResponse.json({ error: "Transaction introuvable" }, { status: 404 });
    if (payment.user_id !== user.id) return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
    if (payment.status !== "pending") {
      return NextResponse.json({ status: payment.status, plan: payment.plan_id || payment.plan, updated: false });
    }
    if (!payment.singpay_id) return NextResponse.json({ status: "pending", updated: false });

    const verified = await verifySingPayById(String(payment.singpay_id), reference, payment.amount);
    if (!verified) return NextResponse.json({ status: "pending", updated: false });
    const terminalStatus = terminalPaymentStatus(verified);
    if (!terminalStatus) return NextResponse.json({ status: "pending", updated: false });

    const { data, error: finalizeError } = await admin.rpc("finalize_singpay_payment", {
      p_reference: reference,
      p_singpay_id: verified.id,
      p_status: terminalStatus,
      p_result: verified.result,
      p_raw_response: verifiedTransactionSummary(verified),
    });
    if (finalizeError) {
      console.error("[payments/status] Finalisation atomique indisponible");
      return NextResponse.json({ error: "Finalisation temporairement indisponible" }, { status: 500 });
    }
    const result = typeof data === "string" ? JSON.parse(data) : data;
    if (!result || result.success !== true) {
      return NextResponse.json({ error: "Finalisation refusée" }, { status: 409 });
    }
    return NextResponse.json({
      status: result.status ?? terminalStatus,
      plan: result.tier ?? payment.plan_id ?? payment.plan,
      subscriptionEndDate: result.subscription_end_date,
      updated: result.status !== "already_processed",
    });
  } catch {
    console.error("[payments/status] Erreur interne de vérification");
    return NextResponse.json({ error: "Vérification temporairement indisponible" }, { status: 500 });
  }
}
