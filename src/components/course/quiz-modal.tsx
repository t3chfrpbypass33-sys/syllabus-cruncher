"use client";

import { useState } from "react";
import { Award, BookOpen, CheckCircle2, ChevronRight, ExternalLink, HelpCircle, Loader2, RotateCcw, Sparkles, X, XCircle } from "lucide-react";
import { enregistrerResultatQuiz, obtenirApprofondissementWeb, obtenirQuizSection } from "@/app/dashboard/cours/actions";
import { setTaskStatus } from "@/app/dashboard/actions";
import type { ApprofondissementWebResult, QuizSection } from "@/lib/ai/types";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

export function QuizModalButton({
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
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<QuizSection | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [xpEarned, setXpEarned] = useState<number | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [complete, setComplete] = useState(false);
  const [webOpen, setWebOpen] = useState(false);
  const [webLoading, setWebLoading] = useState(false);
  const [webResult, setWebResult] = useState<ApprofondissementWebResult | null>(null);
  const [completed, setCompleted] = useState(false);
  const done = isDone || completed;

  async function openQuiz() {
    setOpen(true);
    if (quiz) return;
    setLoading(true);
    setError(null);
    const result = await obtenirQuizSection(sectionId);
    setLoading(false);
    if (!result.ok || !result.quiz) {
      setError(result.error || "Le quiz n'a pas pu être généré.");
      return;
    }
    setQuiz(result.quiz);
    setSessionId(result.sessionId ?? null);
    trackEvent("generate_quiz", { section_id: sectionId, section_title: sectionTitle });
  }

  async function restartQuiz() {
    setIndex(0);
    setAnswers({});
    setComplete(false);
    setQuiz(null);
    setSessionId(null);
    setSaving(false);
    setSaveError(null);
    setSaved(false);
    setXpEarned(null);
    setWebOpen(false);
    setWebResult(null);
    setLoading(true);
    setError(null);
    const result = await obtenirQuizSection(sectionId);
    setLoading(false);
    if (!result.ok || !result.quiz) {
      setError(result.error || "Le quiz n'a pas pu être généré.");
      return;
    }
    setQuiz(result.quiz);
    setSessionId(result.sessionId ?? null);
    trackEvent("generate_quiz", { section_id: sectionId, section_title: sectionTitle });
  }

  async function saveResult() {
    if (!quiz || saving || saved) return;
    if (!sessionId) {
      setSaveError("Session du quiz absente : le score ne peut pas être sauvegardé. Recommence le quiz.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const result = await enregistrerResultatQuiz({
        sessionId,
        answers: quiz.questions.map((_, questionIndex) => answers[questionIndex] ?? -1),
      });
      if (!result.ok) {
        setSaveError(result.error || "Impossible d'enregistrer le score du quiz. Réessaie.");
        return;
      }
      setSaved(true);
      setXpEarned(result.xp_earned ?? 0);
      trackEvent("complete_quiz", {
        section_id: sectionId,
        percentage: Math.round((score / total) * 100),
        xp_earned: result.xp_earned ?? 0,
      });
      if (taskId) {
        const taskResult = await setTaskStatus(taskId, true);
        if (taskResult?.error) {
          setSaveError("Score sauvegardé, mais la tâche n'a pas pu être validée. Réessaie depuis le planning.");
          return;
        }
        setCompleted(true);
        onDoneChange?.(true);
      }
    } catch {
      setSaveError("Erreur réseau pendant la sauvegarde du quiz. Vérifie ta connexion puis réessaie.");
    } finally {
      setSaving(false);
    }
  }

  async function loadWebDive() {
    if (!current || webLoading) return;
    setWebOpen(true);
    if (webResult) return;
    setWebLoading(true);
    const result = await obtenirApprofondissementWeb(sectionId, current.approfondissement.concept_cle);
    setWebResult(result);
    setWebLoading(false);
  }

  const current = quiz?.questions[index];
  const selected = answers[index];
  const answered = selected !== undefined;
  const correct = answered && selected === current?.reponse_correcte_index;
  const total = quiz?.questions.length ?? 0;
  const score = quiz?.questions.reduce((sum, q, i) => sum + (answers[i] === q.reponse_correcte_index ? 1 : 0), 0) ?? 0;

  return (
    <>
      <button
        type="button"
        onClick={openQuiz}
        className={cn(
          "flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-bold shadow-sm transition-transform active:scale-95",
          done
            ? "bg-surface-container-high text-primary hover:bg-surface-container-highest"
            : "bg-primary-fixed text-on-primary-fixed-variant hover:bg-primary-fixed/80"
        )}
      >
        <HelpCircle className="h-4 w-4" />
        {done ? "Refaire quiz" : "Quiz"}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2 sm:p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Quiz ${sectionTitle}`}>
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-surface shadow-2xl ring-1 ring-outline-variant/30">
            <header className="flex items-center justify-between border-b border-outline-variant/30 px-4 py-3 sm:px-6 sm:py-4">
              <div className="min-w-0 pr-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Entraînement · QCM</span>
                <h2 className="truncate font-heading text-base sm:text-lg font-bold text-on-surface">{sectionTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer le quiz"
                className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-high"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <main className="flex-1 overflow-y-auto p-4 sm:p-6">
              {loading && (
                <div className="flex flex-col items-center py-16 text-center text-on-surface-variant">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="mt-3 text-sm font-semibold">Génération du quiz à partir de ton cours…</p>
                  <p className="mt-1 text-xs text-on-surface-variant">Chaque question est strictement issue du texte.</p>
                </div>
              )}
              {error && (
                <div className="rounded-2xl bg-error-container p-4 text-sm text-destructive" role="alert">
                  {error}
                </div>
              )}

              {quiz && !complete && current && (
                <div className="space-y-4 sm:space-y-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-on-surface-variant">
                    <span>Question {index + 1} sur {total}</span>
                    <span>{Math.round((index + 1) / total * 100)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(index + 1) / total * 100}%` }} />
                  </div>
                  <div className="rounded-2xl bg-surface-container-low p-3.5 sm:p-5">
                    <p className="font-semibold text-sm sm:text-base leading-relaxed text-on-surface">{current.question}</p>
                  </div>
                  <div className="grid gap-2 sm:gap-2.5">
                    {current.options.map((option, i) => {
                      const isRight = i === current.reponse_correcte_index;
                      const isSelected = selected === i;
                      let style = "border-outline-variant/40 bg-surface text-on-surface hover:bg-surface-container-low";
                      if (answered && isRight) style = "border-emerald-500 bg-emerald-500/10 text-emerald-900 font-semibold";
                      else if (answered && isSelected) style = "border-rose-500 bg-rose-500/10 text-rose-900";
                      else if (answered) style = "border-outline-variant/20 opacity-55";
                      return (
                        <button
                          key={`${current.id}-${i}`}
                          type="button"
                          disabled={answered}
                          onClick={() => setAnswers((prev) => ({ ...prev, [index]: i }))}
                          className={cn("flex w-full items-center gap-2.5 sm:gap-3 rounded-xl border p-3 sm:p-3.5 text-left text-xs sm:text-sm transition-colors", style)}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-container-high text-xs font-bold">
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="flex-1 break-words">{option}</span>
                          {answered && isRight && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                          {answered && isSelected && !isRight && <XCircle className="h-5 w-5 shrink-0 text-rose-600" />}
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div className="space-y-3">
                      <div className={cn("rounded-2xl border p-3.5 sm:p-4", correct ? "border-emerald-500/30 bg-emerald-500/10" : "border-rose-500/30 bg-rose-500/10")}>
                        <p className={cn("flex items-center gap-2 text-xs sm:text-sm font-bold", correct ? "text-emerald-800" : "text-rose-800")}>
                          {correct ? <CheckCircle2 className="h-4 w-4 sm:h-5 sm:w-5" /> : <XCircle className="h-4 w-4 sm:h-5 sm:w-5" />}
                          {correct ? "Bonne réponse !" : "Preuve dans le cours :"}
                        </p>
                        <div className="mt-2.5 rounded-xl bg-surface/80 p-3">
                          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-primary">
                            <BookOpen className="h-3.5 w-3.5" /> Citation exacte
                          </p>
                          <blockquote className="border-l-2 border-primary pl-2.5 text-xs sm:text-sm italic leading-relaxed text-on-surface-variant">
                            « {current.citation_exacte_cours} »
                          </blockquote>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={loadWebDive}
                        className="flex w-full items-center justify-between rounded-xl bg-surface-container-low px-3.5 py-2.5 text-left text-xs font-bold text-primary hover:bg-surface-container"
                      >
                        <span className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4" /> Approfondir sur le web
                        </span>
                        <ChevronRight className={cn("h-4 w-4 transition-transform", webOpen && "rotate-90")} />
                      </button>

                      {webOpen && (
                        <section className="space-y-3 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-3.5 sm:p-4" aria-label="Approfondissement web">
                          <div className="rounded-xl bg-primary/5 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Dans ton cours</p>
                            <p className="mt-1 text-xs text-on-surface-variant">{current.approfondissement.concept_cle}</p>
                          </div>
                          {webLoading && (
                            <div className="flex items-center gap-2 py-3 text-xs text-on-surface-variant">
                              <Loader2 className="h-4 w-4 animate-spin" /> Recherche de sources…
                            </div>
                          )}
                          {!webLoading && webResult?.synthese_web && (
                            <p className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-on-surface">{webResult.synthese_web}</p>
                          )}
                          {!webLoading && !!webResult?.sources.length && (
                            <div className="space-y-1.5">
                              {webResult.sources.map((source, i) => (
                                <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-outline-variant/30 bg-surface p-2.5 hover:bg-surface-container-low">
                                  <span className="flex items-start justify-between gap-2 text-xs font-semibold text-primary">
                                    <span>[{i + 1}] {source.title}</span>
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                  </span>
                                </a>
                              ))}
                            </div>
                          )}
                        </section>
                      )}
                    </div>
                  )}
                </div>
              )}

              {quiz && complete && (
                <div className="flex flex-col items-center py-6 sm:py-9 text-center">
                  <span className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                    <Award className="h-8 w-8 sm:h-10 sm:w-10" />
                  </span>
                  <h3 className="mt-4 font-heading text-xl sm:text-2xl font-bold text-on-surface">{score}/{total}</h3>
                  <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
                    {Math.round(score / total * 100)}% de bonnes réponses sur cette section.
                  </p>
                  {saved ? (
                    <p className="mt-4 rounded-xl bg-primary/10 px-4 py-2 text-xs sm:text-sm font-bold text-primary">
                      +{xpEarned ?? 0} XP enregistrés ✓
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={saveResult}
                      disabled={saving}
                      className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-on-primary disabled:opacity-60"
                    >
                      {saving ? "Enregistrement…" : taskId ? "Valider cette révision" : "Enregistrer mon score"}
                    </button>
                  )}
                  {saveError && <p className="mt-2 text-xs text-destructive" role="alert">{saveError}</p>}
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={restartQuiz}
                      className="flex items-center gap-2 rounded-xl border border-outline-variant/40 px-4 py-2.5 text-xs font-bold"
                    >
                      <RotateCcw className="h-4 w-4" /> Recommencer
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-on-primary"
                    >
                      Terminer
                    </button>
                  </div>
                </div>
              )}
            </main>

            {quiz && !complete && current && (
              <footer className="flex items-center justify-between border-t border-outline-variant/30 bg-surface-container-lowest px-4 py-3 sm:px-6">
                <span className="text-[11px] sm:text-xs text-on-surface-variant">
                  {answered ? "Réponse enregistrée" : "Choisis une réponse"}
                </span>
                <button
                  type="button"
                  disabled={!answered}
                  onClick={() => index + 1 < total ? (setIndex(index + 1), setWebOpen(false), setWebResult(null)) : setComplete(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary disabled:opacity-40"
                >
                  {index + 1 < total ? "Question suivante" : "Voir mon score"}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </footer>
            )}
          </div>
        </div>
      )}
    </>
  );
}
