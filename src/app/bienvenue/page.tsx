import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Onboarding } from "@/components/onboarding/onboarding";
import { getCurrentProfile } from "@/lib/supabase/profile";

export const metadata: Metadata = { title: "Bienvenue — Syllabus Cruncher" };

export default async function BienvenuePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.onboarded) redirect("/dashboard");
  return <Onboarding initialName={profile.fullName} />;
}