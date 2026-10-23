import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  terminalPaymentStatus,
  verifiedTransactionSummary,
  verifySingPayByReference,
} from "@/lib/payments/singpay-verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_BODY_BYTES = 32 * 1024;

function extractReference(payload: unknown): string | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  const nested = root.transaction;
  const transaction = nested && typeof nested === "object" && !Array.isArray(nested)
    ? nested as Record<string, unknown>
    : root;
  const value = transaction.reference;
  return typeof value === "string" && value.trim().length > 0 && value.length <= 160
    ? value.trim()
    : null;
}

export async function POST(request: Request) {
  const declaredSize = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredSize) && declaredSize > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Notification trop volumineuse" }, { status: 413 });
  }

  let payload: unknown;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Notification trop volumineuse" }, { status: 413 });
    }
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const reference = extractReference(payload);
  if (!reference) return NextResponse.json({ error: "Référence manquante" }, { status: 400 });

  const admin = createAdminClient();
  const { data: payment, error: readError } = await admin
    .from("payments")
    .select("id, reference, user_id, plan, plan_id, billing, amount, status, singpay_id")
    .eq("reference", reference)
    .maybeSingle();

  if (readError) {
    console.error("[singpay/webhook] Erreur de lecture de commande");
    return NextResponse.json({ error: "Vérification temporairement indisponible" }, { status: 500 });
  }
  if (!payment) return NextResponse.json({ error: "Commande inconnue" }, { status: 404 });
  if (payment.status === "success") {
    return NextResponse.json({ received: true, status: "already_processed" });
  }
  if (payment.status !== "pending") {
    return NextResponse.json({ received: true, status: "already_terminal" });
  }

  // Le contenu du callback ne sert qu'à localiser la commande. L'état est relu auprès de SingPay.
  const verified = await verifySingPayByReference(reference, payment.amount);
  if (!verified) {
    // SingPay peut ne pas encore exposer la transaction au moment du callback. Réponse retryable.
    return NextResponse.json({ received: true, status: "pending" });
  }
  if (payment.singpay_id && String(payment.singpay_id) !== verified.id) {
    console.warn("[singpay/webhook] Identifiant distant différent de celui enregistré");
    return NextResponse.json({ error: "Transaction non concordante" }, { status: 409 });
  }

  const status = terminalPaymentStatus(verified);
  if (!status) return NextResponse.json({ received: true, status: "pending" });

  const { data, error } = await admin.rpc("finalize_singpay_payment", {
    p_reference: reference,
    p_singpay_id: verified.id,
    p_status: status,
    p_result: verified.result,
    p_raw_response: verifiedTransactionSummary(verified),
  });
  if (error) {
    console.error("[singpay/webhook] Finalisation atomique indisponible");
    return NextResponse.json({ error: "Finalisation temporairement indisponible" }, { status: 500 });
  }

  const result = typeof data === "string" ? JSON.parse(data) : data;
  if (!result || result.success !== true) {
    console.error("[singpay/webhook] Finalisation refusée par la procédure atomique");
    return NextResponse.json({ error: "Finalisation refusée" }, { status: 409 });
  }

  return NextResponse.json({ received: true, status: result.status ?? status });
}
