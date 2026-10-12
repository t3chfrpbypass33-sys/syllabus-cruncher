"use client";

import { useState } from "react";
import {
  CalendarDays,
  ClipboardPaste,
  FileText,
  Info,
  Lightbulb,
  Loader2,
  Zap,
} from "lucide-react";
import { UpgradeModal } from "@/components/upgrade-modal";
import { useRouter } from "next/navigation";
import { createSyllabus } from "@/app/dashboard/import/actions";
import { formatFCFA, type PlanId } from "@/lib/plans";
import { cn } from "@/lib/utils";

const MIN_CHARS = 200;
const MAX_CHARS = 120_000;

const durations = [
  { min: 15 },
  { min: 25, recommended: true },
  { min: 30 },
  { min: 45, pro: true },
  { min: 60, pro: true },
];

type Message = { type: "error" | "info"; text: string };

const fieldClass =
  "w-full rounded-xl bg-surface-container-low px-3 py-2.5 text-sm text-on-surface outline-none placeholder:text-on-surface-variant/60 focus:ring-2 focus:ring-primary/40";

export function ImportView({ currentPlanId }: { currentPlanId: PlanId }) {
  const isPro = currentPlanId !== "free";

  const router = useRouter();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [duration, setDuration] = useState(25);
  const [examDate, setExamDate] = useState("");
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [perWeek, setPerWeek] = useState(4);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  function pickDuration(min: number, pro?: boolean) {
    if (pro && !isPro) {
      setUpgradeOpen(true);
      return;
    }
    setDuration(min);
  }

  function handleDate(value: string) {
    setExamDate(value);
    if (!value) {
      setDaysLeft(null);
      return;
    }
    const target = new Date(`${value}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setDaysLeft(Math.round((target.getTime() - today.getTime()) / 86_400_000));
  }

  async function handleSubmit() {
    setMessage(null);
    const content = text.trim();

    if (!title.trim()) {
      setMessage({ type: "error", text: "Donne un nom à ton cours (ex : Droit Constitutionnel)." });
      return;
    }
    if (content.length < MIN_CHARS) {
      setMessage({
        type: "error",
        text: `Colle au moins ${MIN_CHARS} caractères de syllabus (tu en as ${content.length}).`,
      });
      return;
    }
    if (daysLeft === null || daysLeft < 1) {
      setMessage({ type: "error", text: "Choisis une date d'examen à venir (au plus tôt demain)." });
      return;
    }

      setLoading(true);
    try {
      const result = await createSyllabus({
        title: title.trim(),
        rawContent: content,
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

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* En-tête */}
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-[22px] font-semibold leading-7 tracking-tight">
          Croquer un nouveau syllabus
        </h1>
        <p className="text-sm text-on-surface-variant">
          Transforme un plan de cours de 50 pages en micro-tâches prêtes à réviser.
        </p>
      </div>

      {/* Onglets source */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-surface-container-low p-1.5 shadow-sm">
        <button
          type="button"
          disabled
          className="flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-semibold text-on-surface-variant opacity-60"
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span className="truncate">PDF / Word</span>
          <span className="rounded bg-surface-container-high px-1 py-0.5 text-[9px] font-bold uppercase">
            Bientôt
          </span>
        </button>
        <button
          type="button"
          aria-pressed
          className="flex items-center justify-center gap-1.5 rounded-lg bg-surface px-3 py-2.5 text-xs font-semibold text-primary shadow-sm"
        >
          <ClipboardPaste className="h-4 w-4 shrink-0" />
          <span className="truncate">Copier-coller le texte</span>
        </button>
      </div>

      {/* Saisie du syllabus */}
      <div className="flex flex-col gap-2 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
        <label htmlFor="title" className="text-sm font-semibold">
          Nom du cours
        </label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          placeholder="Ex : Droit Constitutionnel L2"
          className={fieldClass}
        />

        <label htmlFor="syllabus" className="mt-2 text-sm font-semibold">
          Texte du syllabus
        </label>
        <textarea
          id="syllabus"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_CHARS}
          placeholder="Colle ici le contenu de ton plan de cours : chapitres, objectifs, bibliographie, dates importantes..."
          className={cn(fieldClass, "min-h-56 resize-y leading-relaxed")}
        />
        <div className="flex items-center justify-between text-xs text-on-surface-variant">
          <span>{formatFCFA(text.length)} caractères</span>
          {text.length > 0 && (
            <button
              type="button"
              onClick={() => setText("")}
              className="font-semibold text-primary"
            >
              Effacer
            </button>
          )}
        </div>
      </div>

      {/* Optimisation du découpage */}
      <div className="flex flex-col gap-4">
        <h2 className="font-heading text-lg font-semibold">Optimisation du découpage</h2>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Durée préférée par session</span>
            <span className="text-xs font-medium text-secondary">Idéal Pomodoro</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {durations.map(({ min, recommended, pro }) => {
              const selected = duration === min;
              return (
                <button
                  key={min}
                  type="button"
                  onClick={() => pickDuration(min, pro)}
                  aria-pressed={selected}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-sm font-semibold shadow-sm transition-all",
                    recommended && "col-span-2",
                    selected
                      ? "bg-primary text-on-primary shadow-md"
                      : "bg-surface-container-lowest text-on-surface"
                  )}
                >
                  <span>
                    {min} min{recommended ? " (Recommandé)" : ""}
                  </span>
                  {pro && !isPro && (
                    <span className="rounded bg-secondary-container px-1 py-0.5 text-[9px] font-bold text-on-secondary">
                      PRO
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="exam-date" className="flex items-center gap-1.5 text-sm font-semibold">
              <CalendarDays className="h-4 w-4 text-primary" />
              Date du partiel / examen final
            </label>
            {daysLeft !== null && daysLeft >= 0 && (
              <span className="shrink-0 rounded-full bg-secondary-fixed px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed-variant">
                {daysLeft === 0 ? "Aujourd'hui" : `J-${daysLeft}`}
              </span>
            )}
            {daysLeft !== null && daysLeft < 0 && (
              <span className="shrink-0 rounded-full bg-error-container px-2 py-0.5 text-[10px] font-bold text-destructive">
                Date passée
              </span>
            )}
          </div>
          <input
            id="exam-date"
            type="date"
            value={examDate}
            onChange={(e) => handleDate(e.target.value)}
            className={cn(fieldClass, "cursor-pointer")}
          />

          <div className="flex items-center justify-between pt-1">
            <div className="flex flex-col">
              <span className="text-sm font-semibold">Rythme hebdomadaire</span>
              <span className="text-xs text-on-surface-variant">Pour lisser l&apos;effort</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-surface-container-low px-2.5 py-1.5">
              <button
                type="button"
                aria-label="Moins de sessions"
                onClick={() => setPerWeek((n) => Math.max(1, n - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface text-sm font-bold shadow-sm active:scale-95"
              >
                −
              </button>
              <span className="min-w-4 text-center font-heading text-lg font-semibold text-primary">
                {perWeek}
              </span>
              <button
                type="button"
                aria-label="Plus de sessions"
                onClick={() => setPerWeek((n) => Math.min(7, n + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface text-sm font-bold shadow-sm active:scale-95"
              >
                +
              </button>
              <span className="text-xs text-on-surface-variant">/ sem.</span>
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="flex flex-col gap-2">
        {message && (
          <p
            role={message.type === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-2 rounded-xl px-3 py-2 text-sm",
              message.type === "error"
                ? "bg-error-container text-destructive"
                : "bg-surface-container-high text-on-surface-variant"
            )}
          >
            {message.type === "info" && <Info className="mt-0.5 h-4 w-4 shrink-0" />}
            {message.text}
          </p>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-primary to-primary-container text-on-primary shadow-lg shadow-primary/25 transition-all active:scale-[0.98] disabled:opacity-70"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Zap className="h-5 w-5" />}
          <span className="font-heading text-lg font-semibold tracking-wide">
            {loading ? "Analyse en cours..." : "Cruncher mon Syllabus ⚡"}
          </span>
        </button>
        <p className="text-center text-xs font-medium text-on-surface-variant">
          Ton plan de révision sera généré jusqu&apos;à ta date d&apos;examen.
        </p>
      </div>

      {/* Conseil */}
      <div className="flex items-start gap-3 rounded-2xl bg-surface-container-high p-4 shadow-sm">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary-fixed text-on-secondary-fixed-variant">
          <Lightbulb className="h-5 w-5" />
        </span>
        <div className="flex flex-col">
          <span className="mb-0.5 text-sm font-semibold">Conseil anti-paralysie</span>
          <p className="text-xs text-on-surface-variant">
            Des sessions courtes de 25 minutes suivies de 5 minutes de pause sont plus faciles à
            démarrer qu&apos;un bloc de deux heures. Commence petit, tu continueras plus longtemps.
          </p>
        </div>
      </div>

      <UpgradeModal planId="pro" open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}