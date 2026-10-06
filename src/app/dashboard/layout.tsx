import { AppHeader } from "@/components/dashboard/app-header";
import { BottomNav } from "@/components/dashboard/bottom-nav";
import { user } from "@/lib/mock-data";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <AppHeader initial={user.firstName[0]} />
      <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-3 pb-28 pt-20">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}