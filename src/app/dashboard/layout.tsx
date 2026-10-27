import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/dashboard/app-header";
import { BottomNav } from "@/components/dashboard/bottom-nav";
import { whatsappLink } from "@/lib/config";
import { getCurrentProfile } from "@/lib/supabase/profile";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!profile.onboarded) redirect("/bienvenue");

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <AppHeader
        initial={profile.name[0].toUpperCase()}
        name={profile.name}
        email={profile.email}
        subtitle={[profile.level, profile.filiere ?? profile.school].filter(Boolean).join(" · ")}
        plan={profile.effectiveTier}
        isAdmin={profile.isAdmin}
      />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pb-[calc(7.5rem+env(safe-area-inset-bottom))] pt-16 sm:pt-20 md:gap-6 md:px-6 md:pt-24 lg:pb-12">
        {children}
      </main>

      <footer className="hidden border-t border-outline-variant/40 bg-surface-container-lowest lg:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 text-xs text-on-surface-variant">
          <span>© {new Date().getFullYear()} Syllabus Cruncher</span>
          <div className="flex items-center gap-5">
            <Link href="/confidentialite" className="hover:text-primary">
              Confidentialité
            </Link>
            <Link href="/cgu" className="hover:text-primary">
              Conditions
            </Link>
            <a
              href={whatsappLink("Bonjour, j'ai une question sur Syllabus Cruncher : ")}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary"
            >
              Support étudiant
            </a>
          </div>
        </div>
      </footer>

      <BottomNav />
    </div>
  );
}