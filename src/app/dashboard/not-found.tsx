import Link from "next/link";
import { SearchX } from "lucide-react";

export default function DashboardNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-3xl bg-surface-container-lowest p-8 text-center shadow-sm ring-1 ring-outline-variant/30">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant">
        <SearchX className="h-7 w-7" />
      </span>
      <h1 className="font-heading text-xl font-bold tracking-tight">Page introuvable</h1>
      <p className="text-sm text-on-surface-variant">
        Le lien est peut-être périmé, ou le cours a été supprimé.
      </p>
      <div className="mt-2 flex w-full flex-col gap-2">
        <Link
          href="/dashboard/cours"
          className="flex h-12 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md"
        >
          Voir mes cours
        </Link>
        <Link href="/dashboard" className="flex h-11 items-center justify-center text-sm font-semibold text-primary">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
