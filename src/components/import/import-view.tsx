"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardPaste,
  Clock3,
  FileText,
  Lightbulb,
  Loader2,
  ListChecks,
  Sparkles,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { UpgradeModal } from "@/components/upgrade-modal";
import { createSyllabus } from "@/app/dashboard/import/actions";
import { crunch, type CrunchWarning } from "@/lib/engine/crunch";
import {
  diffDays,
  formatMinutes,
  formatShortDate,
  todayInLibreville,
} from "@/lib/dates";
import { type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

const MIN_CHARS = 200;
const MAX_CHARS = 120_000;
const steps = ["Ton cours", "Échéance", "Ton plan", "Vérification"] as const;
const durations = [
  { min: 15 },
  { min: 25, recommended: true },
  { min: 30 },
  { min: 45, pro: true },
  { min: 60, pro: true },
];

const fieldClass =
  "w-full rounded-xl bg-surface-container-low px-3 py-3 text-sm text-on-surface outline-none placeholder:text-on-surface-variant/60 focus:ring-2 focus:ring-primary/40";

type Message = { type: "error" | "info"; text: string };

const warningText: Record<CrunchWarning, string> = {
  capacity: "Le rythme choisi est serré : certaines journées auront plusieurs tâches.",
  chunks: "Aucun titre fiable détecté : le texte sera réparti en sections automatiques.",
  truncated: "Le texte est long : seules les 60 premières sections seront planifiées.",
  thin: "Plusieurs sections sont courtes. Vérifie le découpage avant de continuer.",
};

export function ImportView({ currentPlanId }: { currentPlanId: PlanId }) {
  const router = useRouter();
  const isPro = currentPlanId !== "free";

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [duration, setDuration] = useState(25);
  const [examDate, setExamDate] = useState("");
  const [perWeek, setPerWeek] = useState(4);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const daysLeft = examDate ? diffDays(todayInLibreville(), examDate) : null;
  const preview = useMemo(() => {
    if (text.trim().length < MIN_CHARS || !examDate || daysLeft === null || daysLeft < 1 || daysLeft > 400) {
      return null;
    }
    try {
      return crunch({
        rawContent: text.trim(),
        sessionMinutes: duration,
        examDate,
        sessionsPerWeek: perWeek,
        today: todayInLibreville(),
      });
    } catch {
      return null;
    }
  }, [text, duration, examDate, perWeek, daysLeft]);

  function pickDuration(min: number, pro?: boolean) {
    if (pro && !isPro) {
      setUpgradeOpen(true);
      return;
    }
    setDuration(min);
    setMessage(null);
  }

  function validateStep(): boolean {
    setMessage(null);
    if (step === 0) {
      if (!title.trim()) {
        setMessage({ type: "error", text: "Donne un nom à ton cours pour continuer." });
        return false;
      }
      if (title.trim().length > 80) {
        setMessage({ type: "error", text: "Le nom du cours doit faire 80 caractères maximum." });
        return false;
      }
      if (text.trim().length < MIN_CHARS) {
        setMessage({
          type: "error",
          text: `Colle au moins ${MIN_CHARS} caractères de syllabus (tu en as ${text.trim().length}).`,
        });
        return false;
      }
      return true;
    }
    if (step === 1) {
      if (!examDate || daysLeft === null || daysLeft < 1 || daysLeft > 400) {
        setMessage({ type: "error", text: "Choisis une date entre demain et dans 400 jours." });
        return false;
      }
      return true;
    }
    if (step === 2 && !preview) {
      setMessage({ type: "error", text: "Je n’arrive pas à générer l’aperçu. Vérifie la date et le texte du cours." });
      return false;
    }
    return true;
  }

  function nextStep() {
    if (!validateStep()) return;
    setStep((current) => Math.min(3, current + 1));
  }

  function previousStep() {
    setMessage(null);
    setStep((current) => Math.max(0, current - 1));
  }

  async function pasteFromClipboard() {
    try {
      const pasted = await navigator.clipboard.readText();
      if (!pasted.trim()) {
        setMessage({ type: "info", text: "Ton presse-papiers est vide." });
        return;
      }
      setText((current) => (current ? `${current}\n${pasted}` : pasted).slice(0, MAX_CHARS));
      setMessage(null);
    } catch {
      setMessage({ type: "info", text: "Autorise l’accès au presse-papiers, ou colle ton texte directement dans le champ." });
    }
  }

  async function handleSubmit() {
    if (!validateStep()) return;
    setLoading(true);
    try {
      const result = await createSyllabus({
        title: title.trim(),
        rawContent: text.trim(),
        sessionMinutes: duration,
        examDate,
        sessionsPerWeek: perWeek,
      });
      if (!result.ok) {
        setMessage({ type: "error", text: result.error });
        if (result.code) setUpgradeOpen(true);
        setLoading(false);
        return;
      }
      const notice = result.warnings.length ? `&notice=${result.warnings.join(",")}` : "";
      router.push(`/dashboard?created=${result.taskCount}${notice}`);
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Connexion au serveur impossible. Vérifie ta connexion internet." });
      setLoading(false);
    }
  }

  const selectedDuration = durations.find((item) => item.min === duration);
  const totalMinutes = preview?.tasks.reduce((sum, task) => sum + task.duration_min, 0) ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-4">
      <header className="flex flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">Créer un cours</p>
        <h1 className="font-heading text-2xl font-semibold leading-tight tracking-tight">Un plan clair, prêt à suivre.</h1>
        <p className="text-sm text-on-surface-variant">Quelques détails, puis tu vérifies le planning avant de l’enregistrer.</p>
      </header>

      <nav aria-label="Étapes de création" className="rounded-2xl bg-surface-container-low p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          {steps.map((label, index) => (
            <div key={label} className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                  index < step
                    ? "bg-primary text-on-primary"
                    : index === step
                      ? "bg-primary text-on-primary"
                      : "bg-surface text-on-surface-variant"
                )}
              >
                {index < step ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span className={cn("hidden truncate text-xs font-semibold sm:block", index === step ? "text-primary" : "text-on-surface-variant")}>
                {label}
              </span>
            </div>
          ))}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-high">
          <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-xs font-medium text-on-surface-variant">Étape {step + 1} sur {steps.length} · {steps[step]}</p>
      </nav>

      {step === 0 && (
        <section className="flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-4 shadow-sm sm:p-6" aria-labelledby="step-course-title">
          <div>
            <h2 id="step-course-title" className="font-heading text-lg font-semibold">De quel cours s’agit-il ?</h2>
            <p className="mt-1 text-sm text-on-surface-variant">Colle le plan de cours. On s’occupe de le découper.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-surface-container-low p-1.5">
            <button type="button" disabled className="flex items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-xs font-semibold text-on-surface-variant opacity-60">
              <FileText className="h-4 w-4" /> PDF / Word <span className="rounded bg-surface-container-high px-1 py-0.5 text-[9px] uppercase">Bientôt</span>
            </button>
            <button type="button" aria-pressed="true" className="flex items-center justify-center gap-2 rounded-lg bg-surface px-2 py-2.5 text-xs font-semibold text-primary shadow-sm">
              <ClipboardPaste className="h-4 w-4" /> Copier-coller
            </button>
          </div>
          <label htmlFor="title" className="text-sm font-semibold">Nom du cours</label>
          <input id="title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="Ex. Droit constitutionnel L2" className={fieldClass} />
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="syllabus" className="text-sm font-semibold">Texte du syllabus</label>
            <button type="button" onClick={pasteFromClipboard} className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
              <ClipboardPaste className="h-3.5 w-3.5" /> Coller
            </button>
          </div>
          <textarea id="syllabus" value={text} onChange={(event) => setText(event.target.value.slice(0, MAX_CHARS))} maxLength={MAX_CHARS} placeholder="Colle ici les chapitres, objectifs et notions importantes…" className={cn(fieldClass, "min-h-52 resize-y leading-relaxed")} />
          <div className="flex justify-between text-xs text-on-surface-variant">
            <span>{text.length.toLocaleString("fr-FR")} caractères · minimum {MIN_CHARS}</span>
            {text.length > 0 && <button type="button" onClick={() => setText("")} className="font-semibold text-primary">Effacer</button>}
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="flex flex-col gap-5 rounded-2xl bg-surface-container-lowest p-4 shadow-sm sm:p-6" aria-labelledby="step-date-title">
          <div>
            <h2 id="step-date-title" className="font-heading text-lg font-semibold">Quand as-tu ton examen ?</h2>
            <p className="mt-1 text-sm text-on-surface-variant">On répartit les séances jusqu’à cette date, sans planifier le jour de l’épreuve.</p>
          </div>
          <label htmlFor="exam-date" className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="h-4 w-4 text-primary" />Date du partiel ou de l’examen final</label>
          <input id="exam-date" type="date" value={examDate} min={todayInLibreville()} onChange={(event) => setExamDate(event.target.value)} className={cn(fieldClass, "cursor-pointer")} />
          {daysLeft !== null && (
            <p className={cn("text-sm font-medium", daysLeft >= 1 && daysLeft <= 400 ? "text-primary" : "text-destructive")}>
              {daysLeft >= 1 && daysLeft <= 400 ? `Il reste ${daysLeft} jour${daysLeft > 1 ? "s" : ""}.` : "Choisis une date entre demain et dans 400 jours."}
            </p>
          )}
          <div className="flex flex-col gap-3 rounded-xl bg-surface-container-low p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold">Rythme hebdomadaire</p>
              <p className="text-xs text-on-surface-variant">Combien de séances veux-tu faire chaque semaine ?</p>
            </div>
            <div className="flex items-center gap-3 self-start rounded-xl bg-surface px-2 py-1.5 shadow-sm sm:self-auto">
              <button type="button" aria-label="Réduire le nombre de séances" onClick={() => setPerWeek((value) => Math.max(1, value - 1))} className="h-9 w-9 rounded-lg bg-surface-container-low text-lg font-bold text-primary">−</button>
              <span className="min-w-12 text-center font-heading text-lg font-semibold">{perWeek} / 7</span>
              <button type="button" aria-label="Augmenter le nombre de séances" onClick={() => setPerWeek((value) => Math.min(7, value + 1))} className="h-9 w-9 rounded-lg bg-surface-container-low text-lg font-bold text-primary">+</button>
            </div>
          </div>
          <p className="rounded-xl bg-surface-container-high p-3 text-sm text-on-surface-variant">Tu pourras ajuster les tâches dans ton planning après la création.</p>
        </section>
      )}

      {step === 2 && (
        <section className="flex flex-col gap-5" aria-labelledby="step-plan-title">
          <div>
            <h2 id="step-plan-title" className="font-heading text-lg font-semibold">Voici le découpage proposé</h2>
            <p className="mt-1 text-sm text-on-surface-variant">Choisis la durée d’une séance et vérifie l’aperçu avant de continuer.</p>
          </div>
          <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold">Durée par séance</span>
              <span className="text-xs font-medium text-secondary">25 min conseillé</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {durations.map(({ min, recommended, pro }) => (
                <button key={min} type="button" onClick={() => pickDuration(min, pro)} aria-pressed={duration === min} className={cn("flex min-h-11 items-center justify-center gap-1 rounded-xl px-2 py-2 text-sm font-semibold shadow-sm transition-colors", duration === min ? "bg-primary text-on-primary" : "bg-surface-container-low text-on-surface")}>
                  {min} min {pro && !isPro && <span className="rounded bg-secondary-container px-1 text-[9px] font-bold text-on-secondary">PRO</span>}{recommended && <span className="sr-only">recommandé</span>}
                </button>
              ))}
            </div>
          </div>
          {preview ? (
            <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-heading text-lg font-semibold">{title.trim()}</p>
                  <p className="mt-1 text-sm text-on-surface-variant">Jusqu’au {formatShortDate(examDate)} · {perWeek} séances par semaine</p>
                </div>
                <Sparkles className="h-5 w-5 shrink-0 text-primary" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-surface-container-low p-3"><p className="font-heading text-xl font-bold text-primary">{preview.sections.length}</p><p className="text-xs text-on-surface-variant">sections</p></div>
                <div className="rounded-xl bg-surface-container-low p-3"><p className="font-heading text-xl font-bold text-primary">{preview.tasks.length}</p><p className="text-xs text-on-surface-variant">séances</p></div>
                <div className="rounded-xl bg-surface-container-low p-3"><p className="font-heading text-xl font-bold text-primary">{formatMinutes(totalMinutes)}</p><p className="text-xs text-on-surface-variant">au total</p></div>
              </div>
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><ListChecks className="h-4 w-4 text-primary" />Premières séances</p>
                <ul className="flex flex-col gap-2">
                  {preview.tasks.slice(0, 4).map((task) => (
                    <li key={`${task.order_index}-${task.title}`} className="flex items-center justify-between gap-3 rounded-xl bg-surface-container-low px-3 py-2.5">
                      <span className="min-w-0 truncate text-sm font-medium">{task.title}</span>
                      <span className="shrink-0 text-xs text-on-surface-variant">{formatShortDate(task.scheduled_date)}</span>
                    </li>
                  ))}
                </ul>
                {preview.tasks.length > 4 && <p className="mt-2 text-xs text-on-surface-variant">+ {preview.tasks.length - 4} autres séances dans le planning</p>}
              </div>
              {preview.warnings.length > 0 && <div className="mt-4 flex flex-col gap-2">{preview.warnings.map((warning) => <p key={warning} className="rounded-xl bg-secondary-fixed px-3 py-2 text-xs text-on-secondary-fixed-variant">{warningText[warning]}</p>)}</div>}
            </div>
          ) : (
            <p className="rounded-xl bg-error-container p-4 text-sm text-destructive">Aperçu indisponible. Vérifie que la date d’examen est valide et que le syllabus contient au moins {MIN_CHARS} caractères.</p>
          )}
        </section>
      )}

      {step === 3 && (
        <section className="flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-4 shadow-sm sm:p-6" aria-labelledby="step-review-title">
          <div>
            <h2 id="step-review-title" className="font-heading text-lg font-semibold">Tout est prêt ?</h2>
            <p className="mt-1 text-sm text-on-surface-variant">Relis les paramètres. Le planning sera créé après confirmation.</p>
          </div>
          <div className="divide-y divide-outline-variant/40 rounded-xl bg-surface-container-low px-4">
            <div className="flex items-start justify-between gap-4 py-3"><span className="text-sm text-on-surface-variant">Cours</span><span className="text-right text-sm font-semibold">{title.trim()}</span></div>
            <div className="flex items-start justify-between gap-4 py-3"><span className="text-sm text-on-surface-variant">Examen</span><span className="text-right text-sm font-semibold">{examDate ? formatShortDate(examDate) : "À définir"}</span></div>
            <div className="flex items-start justify-between gap-4 py-3"><span className="text-sm text-on-surface-variant">Rythme</span><span className="text-right text-sm font-semibold">{perWeek} séances / semaine</span></div>
            <div className="flex items-start justify-between gap-4 py-3"><span className="text-sm text-on-surface-variant">Durée</span><span className="text-right text-sm font-semibold">{duration} min par séance</span></div>
            <div className="flex items-start justify-between gap-4 py-3"><span className="text-sm text-on-surface-variant">Plan généré</span><span className="text-right text-sm font-semibold">{preview ? `${preview.sections.length} sections · ${preview.tasks.length} séances` : "Aperçu indisponible"}</span></div>
          </div>
          <div className="flex items-start gap-3 rounded-xl bg-surface-container-high p-3">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-sm text-on-surface-variant">Les tâches seront réparties à partir d’aujourd’hui et s’arrêteront la veille de l’examen. Tu pourras ensuite les suivre dans le planning.</p>
          </div>
        </section>
      )}

      {message && (
        <p role={message.type === "error" ? "alert" : "status"} className={cn("rounded-xl px-3 py-2.5 text-sm", message.type === "error" ? "bg-error-container text-destructive" : "bg-surface-container-high text-on-surface-variant")}>
          {message.text}
        </p>
      )}

      <div className="flex gap-3">
        {step > 0 && (
          <button type="button" onClick={previousStep} disabled={loading} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-surface-container-low px-4 text-sm font-semibold text-on-surface disabled:opacity-60">
            <ArrowLeft className="h-4 w-4" /> Retour
          </button>
        )}
        {step < 3 ? (
          <button type="button" onClick={nextStep} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-heading text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.99]">
            Continuer <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button type="button" onClick={handleSubmit} disabled={loading || !preview} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-heading text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.99] disabled:opacity-60">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            {loading ? "Création du planning…" : "Créer mon planning"}
          </button>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-2xl bg-surface-container-high p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed-variant"><Lightbulb className="h-5 w-5" /></span>
        <p className="text-xs leading-relaxed text-on-surface-variant"><span className="font-semibold text-on-surface">Conseil anti-paralysie.</span> Des séances courtes sont plus faciles à démarrer qu’un long bloc. Commence petit, tu continueras plus longtemps.</p>
      </div>

      <UpgradeModal planId="pro" open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}
