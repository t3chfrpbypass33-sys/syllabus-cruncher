import type { Billing, PaidPlanId } from "./plans";

/**
 * TODO Semaine 3 : appeler POST /api/checkout/singpay
 * avec { planType, billing } et retourner { checkoutUrl }.
 */
export async function startCheckout(
  planType: PaidPlanId,
  billing: Billing = "monthly"
): Promise<{ checkoutUrl: string }> {
  console.info("[checkout] demandé :", planType, billing);
  await new Promise((r) => setTimeout(r, 600));
  throw new Error("Le paiement sera activé très bientôt. Merci de ta patience !");
}