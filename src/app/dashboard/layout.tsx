import { redirect } from "next/navigation";
import { AppHeader } from "@/components/dashboard/app-header";
import { BottomNav } from "@/components/dashboard/bottom-nav";
import { getCurrentProfile } from "@/lib/supabase/profile";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <AppHeader
        initial={(profile.firstName[0] ?? "?").toUpperCase()}
        name={profile.name}
        email={profile.email}
      />
      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-3 pb-28 pt-20">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
