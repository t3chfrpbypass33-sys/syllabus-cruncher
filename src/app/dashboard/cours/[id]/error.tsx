"use client";

export default function CourseError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-3xl bg-error-container p-8 text-center">
      <h1 className="font-heading text-2xl font-semibold text-destructive">Chargement impossible</h1>
      <p className="text-sm text-destructive">Vérifie ta connexion, puis réessaie.</p>
      <button type="button" onClick={reset} className="mt-2 rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-white">
        Réessayer
      </button>
    </div>
  );
}
