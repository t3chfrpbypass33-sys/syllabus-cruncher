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
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/connexion?next=/dashboard/paiement");
  }

  const params = await searchParams;
  const planId: PaidPlanId = params.plan === "premium" ? "premium" : "pro";
  const billing: Billing = params.billing === "annual" ? "annual" : "monthly";

  // Récupérer les tarifs personnalisés réels depuis plans_config
  const { data: dbPlans } = await supabase.from("plans_config").select("id, price");
  const proMonthly = dbPlans?.find((p) => p.id === "pro")?.price ?? 2500;
  const premiumMonthly = dbPlans?.find((p) => p.id === "premium")?.price ?? 5000;

  const customPrices = {
    pro: {
      monthly: Number(proMonthly),
      annual: Math.round(Number(proMonthly) * 12 * 0.8),
    },
    premium: {
      monthly: Number(premiumMonthly),
      annual: Math.round(Number(premiumMonthly) * 12 * 0.8),
    },
  };

  return (
    <CheckoutView
      initialPlanId={planId}
      initialBilling={billing}
      userEmail={user.email || ""}
      customPrices={customPrices}
    />
  );
}
