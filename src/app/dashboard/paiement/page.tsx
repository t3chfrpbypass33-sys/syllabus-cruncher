import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CheckoutView } from "@/components/paiement/checkout-view";
import type { Billing, PaidPlanId } from "@/lib/plans";

interface PageProps {
  searchParams: Promise<{
    plan?: string;
    billing?: string;
  }>;
}

export default async function PaiementPage({ searchParams }: PageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/connexion?next=/dashboard/paiement");
  }

  const params = await searchParams;
  const planId: PaidPlanId = params.plan === "premium" ? "premium" : "pro";
  const billing: Billing = params.billing === "annual" ? "annual" : "monthly";

  // Récupérer les tarifs personnalisés si configurés en base
  let customPrices: Record<string, { monthly: number; annual: number }> | undefined = undefined;
  const { data: configs } = await supabase.from("plans_config").select("*");
  if (configs && configs.length > 0) {
    customPrices = configs.reduce<Record<string, { monthly: number; annual: number }>>((acc, c) => {
      acc[c.plan_id] = {
        monthly: c.price_monthly,
        annual: c.price_annual,
      };
      return acc;
    }, {});
  }

  return (
    <CheckoutView
      initialPlanId={planId}
      initialBilling={billing}
      userEmail={user.email || ""}
      customPrices={customPrices}
    />
  );
}
