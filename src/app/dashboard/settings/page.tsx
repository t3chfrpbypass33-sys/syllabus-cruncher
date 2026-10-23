import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountActions } from "@/components/settings/account-actions";
import { PasswordCard } from "@/components/settings/password-card";
import { ProfileCard } from "@/components/settings/profile-card";
import { SubscriptionCard } from "@/components/settings/subscription-card";
import { SupportLinks } from "@/components/settings/support-links";
import { diffDays, todayInLibreville } from "@/lib/dates";
import { getCurrentProfile } from "@/lib/supabase/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Paramètres — Syllabus Cruncher" };

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Africa/Libreville",
});

export default async function SettingsPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { count } = await supabase
    .from("syllabi")
    .select("id", { count: "exact", head: true })
    .eq("is_active", true);

  const limit = profile.effectiveTier === "premium" ? null : profile.effectiveTier === "pro" ? 5 : 1;
  const dateLabel = profile.subscriptionEndDate
    ? dateFormat.format(new Date(profile.subscriptionEndDate))
    : null;
  const daysLeft = profile.subscriptionEndDate
    ? Math.max(0, diffDays(todayInLibreville(), profile.subscriptionEndDate.slice(0, 10)))
    : null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <ProfileCard
        id={profile.id}
        email={profile.email}
        fullName={profile.fullName}
        filiere={profile.filiere}
        school={profile.school}
        level={profile.level}
      />
      <SubscriptionCard
        tier={profile.effectiveTier}
        expired={profile.tier !== "free" && profile.effectiveTier === "free"}
        dateLabel={dateLabel}
        used={count ?? 0}
        limit={limit}
        daysLeft={daysLeft}
      />
      <PasswordCard />
      <SupportLinks />
      <AccountActions />
      <p className="pb-2 text-center text-xs text-on-surface-variant">Syllabus Cruncher · version bêta</p>
    </div>
  );
}