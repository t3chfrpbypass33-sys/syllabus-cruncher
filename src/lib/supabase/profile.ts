import { cache } from "react";
import { createClient } from "./server";
import type { PlanId } from "@/lib/plans";

export const getCurrentProfile = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email, tier, subscription_end_date, filiere, school, level, onboarded_at")
    .eq("id", claims.sub)
    .maybeSingle();

  const email = profile?.email ?? (typeof claims.email === "string" ? claims.email : "");
  const name = profile?.full_name?.trim() || email.split("@")[0] || "Étudiant";
  const tier = (profile?.tier ?? "free") as PlanId;
  const endDate = (profile?.subscription_end_date ?? null) as string | null;

  // Un abonnement expiré retombe en gratuit (comme dans la base)
  const paidActive = tier !== "free" && !!endDate && new Date(endDate).getTime() > Date.now();

  return {
    id: claims.sub,
    email,
    name,
    firstName: name.split(" ")[0],
    fullName: (profile?.full_name ?? "") as string,
    filiere: (profile?.filiere ?? null) as string | null,
    school: (profile?.school ?? null) as string | null,
    level: (profile?.level ?? null) as string | null,
    onboarded: Boolean(profile?.onboarded_at),
    tier,
    effectiveTier: (paidActive ? tier : "free") as PlanId,
    subscriptionEndDate: endDate,
  };
});