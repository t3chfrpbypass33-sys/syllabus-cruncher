"use client";

import { useState } from "react";
import { Sparkles, Loader2, X, HelpCircle, BookMarked, CheckCircle2, Check } from "lucide-react";
import { obtenirFicheSection } from "@/app/dashboard/cours/actions";
import { setTaskStatus } from "@/app/dashboard/actions";
import type { FicheRevision } from "@/lib/ai/types";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

export function FicheModalButton({
  sectionId,
  sectionTitle,
  taskId,
  isDone = false,
  onDoneChange,
}: {
  sectionId: string;
  sectionTitle: string;
  taskId?: string;
  isDone?: boolean;
  onDoneChange?: (done: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fiche, setFiche] = useState<FicheRevision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const done = isDone || completed;
  const [validating, setValidating] = useState(false);

  async function handleOpen() {
    setOpen(true);
    if (fiche) return;

    setLoading(true);
    setError(null);
    const res = await obtenirFicheSection(sectionId);
    setLoading(false);

    if (res.ok && res.fiche) {
      setFiche(res.fiche);
      trackEvent("generate_fiche", { section_id: sectionId, section_title: sectionTitle });
    } else {
      setError(res.error || "Impossible de générer la fiche.");
    }
  }

  async function handleValidateTask() {
    if (!taskId) {
      setOpen(false);
      return;
    }
    setValidating(true);
    const res = await setTaskStatus(taskId, true);
    setValidating(false);
    if (!res.error) {
      setCompleted(true);
      onDoneChange?.(true);
      setOpen(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={cn(
          "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm transition-transform active:scale-95",
          done
            ? "bg-surface-container-high text-primary hover:bg-surface-container-highest"
            : "bg-secondary text-on-secondary hover:bg-secondary/90"
        )}
      >
        <Sparkles className="h-4 w-4" />
        {done ? "Revoir fiche" : "Fiche"}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-surface shadow-2xl ring-1 ring-outline-variant/30">
            <header className="flex items-center justify-between border-b border-outline-variant/30 px-4 py-3 sm:px-6 sm:py-4">
              <h3 className="truncate font-heading text-base sm:text-lg font-bold pr-3 text-on-surface">{sectionTitle}</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer la fiche"
                className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">
              {loading && (
                <div className="flex flex-col items-center justify-center py-12 text-on-surface-variant">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="mt-3 text-sm font-medium">Génération de la fiche sans hallucination...</p>
                </div>
              )}

              {error && (
                <div className="rounded-2xl bg-error-container p-4 text-sm text-destructive" role="alert">
                  {error}
                </div>
              )}

              {fiche && (
                <div className="space-y-5">
                  {fiche.definitions && fiche.definitions.length > 0 && (
                    <div>
                      <h4 className="flex items-center gap-2 font-semibold text-primary text-xs uppercase tracking-wider mb-2">
                        <BookMarked className="h-4 w-4" /> Définitions clés
                      </h4>
                      <div className="space-y-2">
                        {fiche.definitions.map((d, i) => (
                          <div key={i} className="rounded-xl bg-surface-container-low p-3 text-xs sm:text-sm">
                            <strong className="text-on-surface">{d.terme} : </strong>
                            <span className="text-on-surface-variant">{d.definition}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {fiche.points_essentiels && fiche.points_essentiels.length > 0 && (
                    <div>
                      <h4 className="flex items-center gap-2 font-semibold text-primary text-xs uppercase tracking-wider mb-2">
                        <CheckCircle2 className="h-4 w-4" /> À retenir absolument
                      </h4>
                      <ul className="space-y-1.5">
                        {fiche.points_essentiels.map((pt, i) => (
                          <li key={i} className="text-xs sm:text-sm text-on-surface-variant flex items-start gap-2">
                            <span className="text-primary font-bold">•</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {fiche.questions_autoevaluation && fiche.questions_autoevaluation.length > 0 && (
                    <div>
                      <h4 className="flex items-center gap-2 font-semibold text-primary text-xs uppercase tracking-wider mb-2">
                        <HelpCircle className="h-4 w-4" /> Auto-évaluation
                      </h4>
                      <div className="space-y-2.5">
                        {fiche.questions_autoevaluation.map((q, i) => (
                          <details key={i} className="rounded-xl bg-surface-container-low p-3 text-xs sm:text-sm group">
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

            {fiche && taskId && (
              <footer className="border-t border-outline-variant/30 bg-surface-container-lowest p-3 sm:p-4">
                <button
                  type="button"
                  onClick={handleValidateTask}
                  disabled={validating}
                  className={cn(
                    "flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold shadow-md transition-transform active:scale-98 disabled:opacity-70",
                    done
                      ? "bg-surface-container text-on-surface"
                      : "bg-primary text-on-primary"
                  )}
                >
                  {validating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {done ? "Fiche déjà validée (Fermer)" : "Valider cette fiche (Terminé)"}
                </button>
              </footer>
            )}
          </div>
        </div>
      )}
    </>
  );
}
