import type { Metadata } from "next";
import { OffresView } from "@/components/offres/offres-view";
import { getCurrentProfile } from "@/lib/supabase/profile";

export const metadata: Metadata = { title: "Offres — Syllabus Cruncher" };

export default async function OffresPage() {
  const profile = await getCurrentProfile();
  return <OffresView currentPlanId={profile?.effectiveTier ?? "free"} />;
}