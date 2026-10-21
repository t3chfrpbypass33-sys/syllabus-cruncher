"use client";

import { useState } from "react";
import { Sparkles, Loader2, X, HelpCircle, BookMarked, CheckCircle2 } from "lucide-react";
import { obtenirFicheSection } from "@/app/dashboard/cours/actions";
import type { FicheRevision } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

export function FicheModalButton({
  sectionId,
  sectionTitle,
}: {
  sectionId: string;
  sectionTitle: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fiche, setFiche] = useState<FicheRevision | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleOpen() {
    setOpen(true);
    if (fiche) return;

    setLoading(true);
    setError(null);
    const res = await obtenirFicheSection(sectionId);
    setLoading(false);

    if (res.ok && res.fiche) {
      setFiche(res.fiche);
    } else {
      setError(res.error || "Impossible de générer la fiche.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={cn(
          "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm transition-transform active:scale-95",
          "bg-secondary-fixed text-on-secondary-fixed-variant hover:bg-secondary-fixed/80"
        )}
      >
        <Sparkles className="h-4 w-4" />
        Fiche
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-surface p-6 shadow-2xl">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-on-surface-variant hover:bg-surface-container"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="font-heading text-xl font-bold pr-8">{sectionTitle}</h3>

            {loading && (
              <div className="flex flex-col items-center justify-center py-12 text-on-surface-variant">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="mt-3 text-sm">Génération de la fiche sans hallucination...</p>
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl bg-error-container p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {fiche && (
              <div className="mt-5 space-y-6">
                {fiche.definitions.length > 0 && (
                  <div>
                    <h4 className="flex items-center gap-2 font-semibold text-primary text-sm mb-2">
                      <BookMarked className="h-4 w-4" /> Définitions clés
                    </h4>
                    <div className="space-y-2">
                      {fiche.definitions.map((d, i) => (
                        <div key={i} className="rounded-xl bg-surface-container-low p-3 text-sm">
                          <strong className="text-on-surface">{d.terme} : </strong>
                          <span className="text-on-surface-variant">{d.definition}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {fiche.points_essentiels.length > 0 && (
                  <div>
                    <h4 className="flex items-center gap-2 font-semibold text-primary text-sm mb-2">
                      <CheckCircle2 className="h-4 w-4" /> À retenir absolument
                    </h4>
                    <ul className="space-y-1.5">
                      {fiche.points_essentiels.map((pt, i) => (
                        <li key={i} className="text-sm text-on-surface-variant flex items-start gap-2">
                          <span className="text-primary font-bold">•</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {fiche.questions_autoevaluation.length > 0 && (
                  <div>
                    <h4 className="flex items-center gap-2 font-semibold text-primary text-sm mb-2">
                      <HelpCircle className="h-4 w-4" /> Auto-évaluation
                    </h4>
                    <div className="space-y-3">
                      {fiche.questions_autoevaluation.map((q, i) => (
                        <details key={i} className="rounded-xl bg-surface-container-low p-3 text-sm group">
                          <summary className="font-medium cursor-pointer text-on-surface">
                            {q.question}
                          </summary>
                          <p className="mt-2 text-xs text-primary font-semibold border-t border-outline-variant/30 pt-2">
                            Réponse : {q.reponse}
                          </p>
                        </details>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
