"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CircleCheck,
  GraduationCap,
  Library,
  Loader2,
  School,
  Sparkles,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { completeOnboarding } from "../../app/bienvenue/actions";
import { FILIERES, LEVELS } from "@/lib/profile-options";
import { cn } from "@/lib/utils";

const STEPS = 5;

const LEVEL_ICONS: Record<string, LucideIcon> = {
  L1: BookOpen,
  L2: Library,
  L3: GraduationCap,
  Master: Award,
  "Grande école": School,
  Autre: Sparkles,
};

const headline =
  "font-heading text-[40px] font-bold leading-[1.05] tracking-tight md:text-5xl";

/* Illustration d'accueil : décorative, sans personnage de marque tierce */
function HeroArt() {
  return (
    <div aria-hidden className="relative mx-auto mt-10 h-64 w-72">
      <div className="absolute left-1/2 top-6 w-60 -translate-x-1/2 rotate-[-3deg]">
        <div className="rounded-3xl bg-surface-container-lowest p-4 shadow-xl ring-1 ring-outline-variant/30 motion-safe:animate-[float_5s_ease-in-out_infinite]">
          <div className="flex items-center justify-between">
            <span className="font-heading text-sm font-semibold">Droit Constitutionnel</span>
            <span className="rounded-full bg-secondary-fixed px-2 py-0.5 text-[10px] font-bold text-on-secondary-fixed-variant">
              J-19
            </span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-surface-container">
            <div className="h-full w-2/5 rounded-full bg-tertiary" />
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-surface-container-low p-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-on-primary">
              <BookOpen className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-semibold">Lire : Chapitre 3</span>
          </div>
        </div>
      </div>

      <div className="absolute -left-3 bottom-8 rotate-[5deg]">
        <div className="flex items-center gap-2 rounded-2xl bg-tertiary-fixed px-3 py-2 shadow-lg motion-safe:animate-[float_4s_ease-in-out_infinite] [animation-delay:600ms]">
          <CircleCheck className="h-4 w-4 text-tertiary" />
          <span className="text-xs font-bold text-on-tertiary-fixed">Session terminée</span>
        </div>
      </div>

      <div className="absolute -right-3 top-0 rotate-[6deg]">
        <div className="flex items-center gap-1.5 rounded-2xl bg-secondary-fixed px-3 py-2 shadow-lg motion-safe:animate-[float_4.5s_ease-in-out_infinite] [animation-delay:1200ms]">
          <span>🔥</span>
          <span className="text-xs font-bold text-on-secondary-fixed-variant">4 jours d&apos;affilée</span>
        </div>
      </div>
    </div>
  );
}

export function Onboarding({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName);
  const [level, setLevel] = useState<string | null>(null);
  const [filiere, setFiliere] = useState<string | null>(null);
  const [school, setSchool] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const first = name.trim().split(/\s+/)[0] ?? "";
  const canContinue = step === 1 ? name.trim().length > 0 : step === 2 ? level !== null : true;

  function next() {
    if (canContinue && step < STEPS - 1) setStep((s) => s + 1);
  }
  function back() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  async function finish(target: string, skip = false) {
    setSaving(true);
    setError(null);
    const result = await completeOnboarding(
      skip
        ? { fullName: "", level: null, filiere: null, school: "" }
        : { fullName: name, level, filiere, school }
    );
    if (result.error) {
      setError(result.error);
      setSaving(false);
      return;
    }
    router.push(target);
    router.refresh();
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-surface text-on-surface">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-secondary-container/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-primary-container/15 blur-3xl"
      />

      {/* Barre du haut */}
      <div className="relative mx-auto flex h-16 w-full max-w-md items-center justify-between px-5 pt-3">
        {step > 0 ? (
          <button
            onClick={back}
            aria-label="Retour"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm ring-1 ring-outline-variant/30 transition-transform active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Zap className="h-4 w-4" />
            </span>
            <span className="font-heading text-lg font-semibold tracking-tight text-primary">
              Syllabus Cruncher
            </span>
          </div>
        )}
        {step === 0 && (
          <button
            onClick={() => finish("/dashboard", true)}
            disabled={saving}
            className="text-sm font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-60"
          >
            Passer
          </button>
        )}
      </div>

      {/* Contenu de l'étape */}
      <main
        key={step}
        className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-4 motion-safe:duration-300"
      >
        {step === 0 && (
          <>
            <h1 className={headline}>
              Révise
              <br />
              sans <span className="text-primary">stress</span>
              <span className="text-secondary-container">.</span>
            </h1>
            <p className="mt-4 max-w-xs text-base text-on-surface-variant">
              Colle ton syllabus : ton plan de révision et tes sessions de lecture sont prêts en quelques
              secondes.
            </p>
            <HeroArt />
          </>
        )}

        {step === 1 && (
          <>
            <h1 className={headline}>
              Comment je
              <br />
              t&apos;<span className="text-primary">appelle</span> ?
            </h1>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") next();
              }}
              maxLength={80}
              autoComplete="given-name"
              aria-label="Ton prénom"
              placeholder="Ton prénom"
              className="mt-8 h-16 w-full rounded-2xl bg-surface-container-lowest px-5 text-lg font-semibold shadow-sm outline-none ring-1 ring-outline-variant/40 placeholder:font-normal placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary"
            />
            <p className="mt-3 text-sm text-on-surface-variant">
              Tu pourras le modifier plus tard dans les paramètres.
            </p>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className={headline}>
              Tu es <span className="text-primary">où</span>
              <br />
              en ce moment ?
            </h1>
            <p className="mb-3 mt-6 text-sm font-semibold text-on-surface-variant">Ton niveau</p>
            <div role="radiogroup" aria-label="Ton niveau" className="grid grid-cols-2 gap-3">
              {LEVELS.map((l) => {
                const Icon = LEVEL_ICONS[l.value] ?? Sparkles;
                const selected = level === l.value;
                return (
                  <button
                    key={l.value}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setLevel(l.value)}
                    className={cn(
                      "flex flex-col gap-3 rounded-3xl p-4 text-left shadow-sm transition-all active:scale-[0.98]",
                      selected
                        ? "bg-primary-fixed/60 ring-2 ring-primary"
                        : "bg-surface-container-lowest ring-1 ring-outline-variant/30 hover:ring-primary/40"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl",
                        selected ? "bg-primary text-on-primary" : "bg-surface-container text-primary"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="flex flex-col">
                      <span className="font-heading text-base font-semibold">{l.label}</span>
                      <span className="text-xs text-on-surface-variant">{l.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className={headline}>
              Qu&apos;est-ce que
              <br />
              tu <span className="text-primary">étudies</span> ?
            </h1>
            <p className="mt-3 text-sm text-on-surface-variant">
              Facultatif : ça nous aide à mieux t&apos;accompagner.
            </p>
            <p className="mb-2 mt-6 text-sm font-semibold text-on-surface-variant">Ta filière</p>
            <div role="radiogroup" aria-label="Ta filière" className="flex flex-wrap gap-2">
              {FILIERES.map((f) => {
                const selected = filiere === f;
                return (
                  <button
                    key={f}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setFiliere(selected ? null : f)}
                    className={cn(
                      "rounded-full px-4 py-2.5 text-sm font-semibold transition-all active:scale-95",
                      selected
                        ? "bg-primary text-on-primary shadow-md"
                        : "bg-surface-container-lowest text-on-surface-variant ring-1 ring-outline-variant/30"
                    )}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
            <label htmlFor="school" className="mb-2 mt-6 text-sm font-semibold text-on-surface-variant">
              Ton université ou ton école
            </label>
            <input
              id="school"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              maxLength={80}
              placeholder="Ex : Université Omar Bongo"
              className="h-14 w-full rounded-2xl bg-surface-container-lowest px-5 text-base font-semibold shadow-sm outline-none ring-1 ring-outline-variant/40 placeholder:font-normal placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary"
            />
          </>
        )}

        {step === 4 && (
          <>
            <span
              aria-hidden
              className="mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary text-on-primary shadow-lg shadow-primary/30"
            >
              <Sparkles className="h-8 w-8" />
            </span>
            <h1 className={headline}>
              C&apos;est parti{first ? `, ${first}` : ""}
              <span className="text-secondary-container"> !</span>
            </h1>
            <p className="mt-4 max-w-sm text-base text-on-surface-variant">
              Ajoute ton premier cours : colle le texte de ton syllabus, ton plan de révision est prêt en quelques
              secondes.
            </p>
          </>
        )}
      </main>

      {/* Bas de page : action + progression */}
      <div className="relative mx-auto w-full max-w-md px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
        {error && (
          <p role="alert" className="mb-3 rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {step < STEPS - 1 ? (
          <button
            onClick={next}
            disabled={!canContinue}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-on-primary shadow-lg shadow-primary/30 transition-all active:scale-[0.98] disabled:bg-primary/40 disabled:shadow-none"
          >
            {step === 0 ? "Commencer" : "Continuer"}
            <ArrowRight className="h-5 w-5" />
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              onClick={() => finish("/dashboard/import")}
              disabled={saving}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-on-primary shadow-lg shadow-primary/30 transition-all active:scale-[0.98] disabled:opacity-70"
            >
              {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              Coller mon syllabus
              {!saving && <ArrowRight className="h-5 w-5" />}
            </button>
            <button
              onClick={() => finish("/dashboard")}
              disabled={saving}
              className="h-11 text-sm font-semibold text-on-surface-variant hover:text-on-surface disabled:opacity-60"
            >
              Je le ferai plus tard
            </button>
          </div>
        )}

        <div
          role="progressbar"
          aria-label="Progression"
          aria-valuemin={1}
          aria-valuemax={STEPS}
          aria-valuenow={step + 1}
          className="mt-4 flex items-center justify-center gap-2"
        >
          {Array.from({ length: STEPS }).map((_, i) => (
            <span
              key={i}
              className={cn(
                "h-2 rounded-full transition-all duration-300",
                i === step ? "w-6 bg-primary" : "w-2 bg-outline-variant"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}