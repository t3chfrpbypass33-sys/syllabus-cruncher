import type { Metadata } from "next";
import { ImportView } from "@/components/import/import-view";
import { getCurrentProfile } from "@/lib/supabase/profile";

export const metadata: Metadata = { title: "Importer — Syllabus Cruncher" };

export default async function ImportPage() {
  const profile = await getCurrentProfile();
  return <ImportView currentPlanId={profile?.effectiveTier ?? "free"} />;
}