"use client";

import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";

export default function DashboardError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-3xl bg-surface-container-lowest p-8 text-center shadow-sm ring-1 ring-outline-variant/30">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-error-container text-destructive">
        <TriangleAlert className="h-7 w-7" />
      </span>
      <h1 className="font-heading text-xl font-bold tracking-tight">La page n&apos;a pas pu se charger</h1>
      <p className="text-sm text-on-surface-variant">Vérifie ta connexion internet, puis réessaie.</p>
      <div className="mt-2 flex w-full flex-col gap-2">
        <button
          onClick={reset}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md"
        >
          <RotateCw className="h-4 w-4" />
          Réessayer
        </button>
        <Link
          href="/dashboard"
          className="flex h-11 items-center justify-center text-sm font-semibold text-primary"
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
