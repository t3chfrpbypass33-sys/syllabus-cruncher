import { checkIsAdmin, getAdminDashboardData } from "./actions";
import { AdminView } from "./admin-view";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { authorized } = await checkIsAdmin();

  if (!authorized) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-red-200 bg-red-50/50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/20">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
            Accès réservé aux administrateurs
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Votre compte ne dispose pas des privilèges nécessaires pour accéder à la console de gestion.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Retour au tableau de bord
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const initialData = await getAdminDashboardData();

  return (
    <main className="min-h-screen bg-[#faf8ff] p-4 md:p-8 dark:bg-zinc-950">
      <AdminView initialData={initialData} />
    </main>
  );
}
