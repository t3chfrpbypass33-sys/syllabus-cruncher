// src/app/dashboard/offres/page.tsx
import type { Metadata } from "next";
import { OffresView } from "@/components/offres/offres-view";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Offres — Syllabus Cruncher" };
export const dynamic = "force-dynamic";

export default async function OffresPage() {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  // Lecture des prix réels modifiés dans l'admin
  const { data: dbPlans } = await supabase
    .from("plans_config")
    .select("id, price");

  const customPrices = {
    pro: dbPlans?.find((p) => p.id === "pro")?.price ?? 2500,
    premium: dbPlans?.find((p) => p.id === "premium")?.price ?? 5000,
  };

  return (
    <OffresView
      currentPlanId={profile?.effectiveTier ?? "free"}
      customPrices={customPrices}
    />
  );
}
