import type { PaidPlanId } from "./plans";

/**
 * TODO Semaine 3 : appeler POST /api/checkout/singpay
 * et retourner { checkoutUrl } renvoyé par l'API Singpay.
 */
export async function startCheckout(planType: PaidPlanId): Promise<{ checkoutUrl: string }> {
  console.info("[checkout] plan demandé :", planType);
  await new Promise((r) => setTimeout(r, 600));
  throw new Error("Le paiement sera activé très bientôt. Merci de ta patience !");
}