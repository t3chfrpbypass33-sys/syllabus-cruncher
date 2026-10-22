// src/lib/checkout.ts
import type { Billing, PaidPlanId } from "./plans";

export async function startCheckout(
  planType: PaidPlanId,
  billing: Billing = "monthly",
  promoCode?: string
): Promise<{ checkoutUrl: string }> {
  console.info("[checkout] demandé :", { planType, billing, promoCode });
  await new Promise((r) => setTimeout(r, 600));
  throw new Error("Le paiement sera activé très bientôt. Merci de ta patience !");
}
