import type { Metadata } from "next";
import { PlanningView } from "@/components/planning/planning-view";
import { getCurrentProfile } from "@/lib/supabase/profile";

export const metadata: Metadata = { title: "Planning — Syllabus Cruncher" };

export default async function PlanningPage() {
  const profile = await getCurrentProfile();
  return <PlanningView currentPlanId={profile?.effectiveTier ?? "free"} />;
}