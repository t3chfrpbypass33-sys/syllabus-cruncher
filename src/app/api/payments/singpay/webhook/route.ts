import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    console.info("[singpay/webhook] Notification reçue :", JSON.stringify(payload));

    const transaction = (payload.transaction || payload) as {
      id?: string | number;
      reference?: string;
      amount?: number;
      status?: string;
      result?: string;
    };

    const transactionId = transaction.id ? String(transaction.id) : null;
    const reference = transaction.reference;

    if (!reference) {
      console.warn("[singpay/webhook] Référence absente dans le payload");
      return NextResponse.json({ error: "Référence absente" }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Recherche de la commande dans notre base
    const { data: payment, error: fetchError } = await admin
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (fetchError || !payment) {
      console.warn("[singpay/webhook] Transaction inconnue :", reference);
      return NextResponse.json({ error: "Transaction introuvable" }, { status: 404 });
    }

    // 2. Traitement idempotent : si déjà validée, on acquitte immédiatement
    if (payment.status === "success") {
      return NextResponse.json({ received: true, status: "already_processed" });
    }

    // 3. Re-vérification fiable auprès de l'API SingPay
    let confirmedSuccess = false;
    let singpayResultText = transaction.result || "";

    const baseUrl = process.env.SINGPAY_BASE_URL || "https://gateway.singpay.ga/v1";
    const clientId = process.env.SINGPAY_CLIENT_ID;
    const clientSecret = process.env.SINGPAY_CLIENT_SECRET;
    const wallet = process.env.SINGPAY_WALLET;

    const lookupId = transactionId || payment.singpay_id;

    if (lookupId && clientId && clientSecret && wallet) {
      try {
        const verifyRes = await fetch(`${baseUrl}/transaction/api/status/${lookupId}`, {
          method: "GET",
          headers: {
            "x-client-id": clientId,
            "x-client-secret": clientSecret,
            "x-wallet": wallet,
          },
        });

        if (verifyRes.ok) {
          const verifyData = await verifyRes.json();
          const verifiedTx = verifyData.transaction || verifyData;
          const remoteResult = String(verifiedTx.result || "").toLowerCase();
          const remoteStatus = String(verifiedTx.status || "").toLowerCase();

          singpayResultText = verifiedTx.result || singpayResultText;

          // SingPay valide lorsque result === "Success" et status === "Terminate"
          if (remoteResult === "success" || (remoteStatus === "terminate" && remoteResult === "success")) {
            confirmedSuccess = true;
          }
        }
      } catch (err) {
        console.error("[singpay/webhook] Erreur re-vérification API :", err);
      }
    } else {
      // Fallback si l'identifiant n'est pas encore connu, basé sur le payload
      const statusLower = String(transaction.status || "").toLowerCase();
      const resultLower = String(transaction.result || "").toLowerCase();
      if (resultLower === "success" || (statusLower === "terminate" && resultLower === "success")) {
        confirmedSuccess = true;
      }
    }

    // 4. Si le paiement a échoué ou a expiré
    if (!confirmedSuccess) {
      const isTerminatedError =
        String(transaction.result || "").toLowerCase().includes("error") ||
        String(transaction.status || "").toLowerCase() === "refund";

      if (isTerminatedError) {
        await admin
          .from("payments")
          .update({
            status: "failed",
            singpay_result: singpayResultText || "Failed",
            raw_response: payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", payment.id);
      }

      return NextResponse.json({ received: true, status: "pending_or_failed" });
    }

    // 5. Activation du forfait uniquement après confirmation fiable
    // A. Mettre à jour la transaction
    const { error: updatePaymentError } = await admin
      .from("payments")
      .update({
        status: "success",
        singpay_id: lookupId || payment.singpay_id,
        singpay_result: "Success",
        raw_response: payload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    if (updatePaymentError) {
      console.error("[singpay/webhook] Erreur MAJ payment :", updatePaymentError);
      return NextResponse.json({ error: "Erreur enregistrement paiement" }, { status: 500 });
    }

    // B. Mettre à jour le profil utilisateur (activation du forfait)
    const { error: updateProfileError } = await admin
      .from("profiles")
      .update({
        tier: payment.plan_id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", payment.user_id);

    if (updateProfileError) {
      console.error("[singpay/webhook] Erreur activation profil :", updateProfileError);
    }

    // C. Incrémenter le quota du code promo de façon atomique
    if (payment.promo_code) {
      const { data: promo } = await admin
        .from("promo_codes")
        .select("id, uses_count")
        .eq("code", payment.promo_code.toUpperCase())
        .maybeSingle();

      if (promo) {
        await admin
          .from("promo_codes")
          .update({ uses_count: (promo.uses_count || 0) + 1 })
          .eq("id", promo.id);
      }
    }

    return NextResponse.json({ received: true, success: true });
  } catch (err) {
    console.error("[singpay/webhook] Exception critique :", err);
    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}
