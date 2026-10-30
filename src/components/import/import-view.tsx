"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardPaste,
  FileText,
  Info,
  Loader2,
  RefreshCw,
  UploadCloud,
  X,
} from "lucide-react";
import { createSyllabus } from "@/app/dashboard/import/actions";
import { addDays, diffDays, formatLongDate, formatShortDate, todayInLibreville } from "@/lib/dates";
import { crunch, extractSyllabusSections, type CrunchWarning, type DetectedSection, type SectionKind } from "@/lib/engine/crunch";
import { extractFile, ExtractError, type Block, type ExtractedDocument } from "@/lib/extract";
import type { PlanId } from "@/lib/plans";
import { guessTitle } from "@/lib/title-guess";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";

const MIN_CHARS = 200;
const MAX_CHARS = 120_000;
const STEPS = 5;

const DURATIONS = [
  { min: 15, pro: false },
  { min: 25, pro: false },
  { min: 30, pro: false },
  { min: 45, pro: true },
  { min: 60, pro: true },
];
const RHYTHMS = [2, 3, 4, 5, 6, 7];
const QUICK_DATES = [
  { label: "Dans 2 semaines", days: 14 },
  { label: "Dans 1 mois", days: 30 },
  { label: "Dans 2 mois", days: 60 },
  { label: "Dans 3 mois", days: 90 },
];

const WARNING_TEXT: Record<CrunchWarning, string> = {
  capacity:
    "Il y a plus de tâches que de jours d'étude : certains jours en contiennent plusieurs. Augmente le rythme ou recule la date pour alléger.",
  chunks: "Aucun titre de chapitre détecté : le texte sera découpé en sections de taille égale.",
  truncated: "Plus de 60 sections détectées : seules les 60 premières seront planifiées.",
  thin: "Ton texte ressemble à un plan de cours : la plupart des sections ne contiennent qu'un titre. La lecture sera courte.",
};

const headline = "font-heading text-[34px] font-bold leading-[1.08] tracking-tight md:text-4xl";
const bigInput =
  "h-16 w-full rounded-2xl bg-surface-container-lowest px-5 text-lg font-semibold shadow-sm outline-none ring-1 ring-outline-variant/40 placeholder:font-normal placeholder:text-on-surface-variant/50 focus:ring-2 focus:ring-primary";

function checkStructure(blocks: Block[]) {
  return blocks.some((block) => block.type === "heading")
    ? []
    : [{ message: "Aucun titre de chapitre détecté : le texte sera découpé en sections de taille égale." }];
}

function Chip({
  selected,
  onClick,
  children,
  disabled,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      disabled={disabled}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-all active:scale-95",
        selected
          ? "bg-primary text-on-primary shadow-md"
          : "bg-surface-container-lowest text-on-surface-variant ring-1 ring-outline-variant/40 hover:ring-primary/40"
      )}
    >
      {children}
    </button>
  );
}

export function ImportView({ currentPlanId }: { currentPlanId: PlanId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isPro = currentPlanId !== "free";
  const maxPhotos =
    currentPlanId === "premium" ? 15 : currentPlanId === "pro" ? 7 : 1;

  const defaultMode = searchParams.get("mode") === "pdf" ? "pdf" : "text";
  const [tab, setTab] = useState<"text" | "pdf">(defaultMode);

  const [step, setStep] = useState(0);
  const [text, setText] = useState("");
  const [blocks, setBlocks] = useState<Block[] | undefined>(undefined);
  const [fileDoc, setFileDoc] = useState<ExtractedDocument | null>(null);
  const [sections, setSections] = useState<DetectedSection[]>([]);
  const [parsing, setParsing] = useState(false);

  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [examDate, setExamDate] = useState("");
  const [perWeek, setPerWeek] = useState(4);
  const [duration, setDuration] = useState(25);
  const [proNote, setProNote] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaHit, setQuotaHit] = useState(false);
  const [extractingImage, setExtractingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const chars = text.trim().length;
  const daysLeft = examDate ? diffDays(todayInLibreville(), examDate) : null;
  const dateOk = daysLeft !== null && daysLeft >= 1 && daysLeft <= 400;

  const canContinue = step === 0
    ? chars >= MIN_CHARS && !parsing
    : step === 1
      ? title.trim().length > 0
      : step === 2
        ? sections.some((section) => section.kind !== "excluded")
        : step === 3
          ? dateOk
          : true;

  function close() {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  }

  function back() {
    setError(null);
    if (step === 0) close();
    else setStep((s) => s - 1);
  }

  function next() {
    setError(null);
    if (!canContinue) return;
    if (step === 0 && !titleTouched) {
      const heading = blocks?.find((b) => b.type === "heading")?.text;
      const guessed = heading
        ? (heading.length > 80 ? `${heading.slice(0, 79)}…` : heading)
        : guessTitle(text);
      setTitle(guessed);
    }
    if (step === 1) setSections(extractSyllabusSections(text.trim(), blocks));
    setStep((s) => Math.min(STEPS - 1, s + 1));
  }

  async function pasteFromClipboard() {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.trim()) {
        setBlocks(undefined);
        setFileDoc(null);
        setText((prev) => (prev ? `${prev}\n\n${clip}` : clip).slice(0, MAX_CHARS));
      } else {
        setError("Le presse-papiers est vide. Copie d'abord ton texte.");
      }
    } catch {
      setError("Impossible de lire le presse-papiers. Colle le texte directement dans la zone.");
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    // 1. Récupère la liste de tous les fichiers sélectionnés (au pluriel : files)
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // 2. Vérification de la limite selon le plan
    if (files.length > maxPhotos) {
      setError(
        `Limite atteinte : ton forfait autorise ${maxPhotos} photo(s) max simultanée(s) (${files.length} sélectionnée(s)).`
      );
      if (e.target) e.target.value = "";
      return;
    }

    setError(null);
    setExtractingImage(true);

    try {
      const formData = new FormData();
      // On ajoute chaque photo dans l'envoi
      files.forEach((file) => formData.append("images", file));

      // Vérification préalable de la taille globale
      const totalSizeMb = files.reduce((acc, f) => acc + f.size, 0) / (1024 * 1024);
      if (totalSizeMb > 30) {
        setError("Le total des photos dépasse 30 Mo. Sélectionnez des photos moins volumineuses.");
        return;
      }


      const res = await fetch("/api/import/image", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec de l'analyse.");
      }

      if (data.text) {
        setText((prev) =>
          (prev ? `${prev}\n\n${data.text}` : data.text).slice(0, MAX_CHARS)
        );
        setTab("text");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'extraire le texte de la photo."
      );
    } finally {
      setExtractingImage(false);
      if (e.target) e.target.value = "";
    }
  }



  async function handleFile(file?: File) {
    if (!file) return;
    setParsing(true);
    setError(null);
    try {
      const doc = await extractFile(file);
      setFileDoc(doc);
      setBlocks(doc.blocks);
      setText(doc.text.slice(0, MAX_CHARS));
      if (!titleTouched) {
        const firstHead = doc.blocks.find((b) => b.type === "heading")?.text;
        if (firstHead) setTitle(firstHead);
      }
    } catch (e) {
      setError(e instanceof ExtractError ? e.message : "Erreur de lecture du document.");
    } finally {
      setParsing(false);
    }
  }

  function pickDuration(min: number, pro: boolean) {
    if (pro && !isPro) {
      setProNote(true);
      return;
    }
    setProNote(false);
    setDuration(min);
  }

  const structureIssues = useMemo(() => {
    return blocks ? checkStructure(blocks) : [];
  }, [blocks]);

  const preview = useMemo(() => {
    if (step !== 4 || !dateOk) return null;
    try {
      const r = crunch({
        rawContent: text.trim(),
        sessionMinutes: duration,
        examDate,
        sessionsPerWeek: perWeek,
        today: todayInLibreville(),
        blocks,
        classifiedSections: sections,
      });
      return {
        ok: true as const,
        sections: r.unitCount,
        tasks: r.tasks.length,
        pedagogical: r.pedagogicalCount,
        outlines: r.outlineCount,
        first: r.tasks[0]?.scheduled_date ?? null,
        warnings: r.warnings,
      };
    } catch (e) {
      return { ok: false as const, message: e instanceof Error ? e.message : "Aperçu indisponible." };
    }
  }, [step, dateOk, text, duration, examDate, perWeek, blocks, sections]);

  async function submit() {
    setLoading(true);
    setError(null);
    setQuotaHit(false);
    try {
      const result = await createSyllabus({
        title: title.trim(),
        rawContent: text.trim(),
        sessionMinutes: duration,
        examDate,
        sessionsPerWeek: perWeek,
        blocks,
        classifiedSections: sections.map(({ title, content, kind, blocks }) => ({ title, content, kind, blocks })),
      });
      if (!result.ok) {
        setError(result.error);
        setQuotaHit(Boolean(result.code));
        setLoading(false);
        return;
      }
      trackEvent("create_syllabus", { task_count: result.taskCount, session_duration: duration });
      trackEvent("create_syllabus", { task_count: result.taskCount, session_duration: duration });
      const notice = result.warnings.length ? `&notice=${result.warnings.join(",")}` : "";
      router.push(`/dashboard?created=${result.taskCount}${notice}`);
      router.refresh();
    } catch {
      setError("Connexion au serveur impossible. Vérifie ta connexion internet.");
      setLoading(false);
    }
  }

  const counter =
    chars === 0
      ? `Minimum ${MIN_CHARS} caractères`
      : chars < MIN_CHARS
        ? `Encore ${MIN_CHARS - chars} caractères`
        : `${chars.toLocaleString("fr-FR")} caractères`;

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-surface text-on-surface">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary-fixed/60 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-secondary-fixed/50 blur-3xl"
      />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 md:px-8">
        <header className="flex h-16 items-center justify-between pt-3">
          <button
            onClick={back}
            aria-label={step === 0 ? "Fermer" : "Retour"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-container-lowest shadow-sm ring-1 ring-outline-variant/30 transition-transform active:scale-95"
          >
            {step === 0 ? <X className="h-5 w-5" /> : <ArrowLeft className="h-5 w-5" />}
          </button>
          <span className="text-sm font-semibold text-on-surface-variant">
            Étape {step + 1} sur {STEPS}
          </span>
        </header>

        <main
          key={step}
          className="flex flex-1 flex-col pt-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-4 motion-safe:duration-300"
        >
          {step === 0 && (
            <>
              <h1 className={headline}>Ajoute ton cours</h1>
              <p className="mt-2 text-base text-on-surface-variant">
                {tab === "pdf"
                  ? "Importe ton fichier PDF ou Word. Les chapitres, listes et tableaux sont préservés."
                  : "Colle le texte de ton syllabus ou de ton cours. L'application le découpe en sections."}
              </p>

              {/* Onglets interactifs */}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTab("text")}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all active:scale-95",
                    tab === "text"
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-lowest text-on-surface-variant ring-1 ring-outline-variant/30"
                  )}
                >
                  <ClipboardPaste className="h-4 w-4" />
                  Texte
                </button>

                <button
                  type="button"
                  onClick={() => setTab("pdf")}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all active:scale-95",
                    tab === "pdf"
                      ? "bg-primary text-on-primary shadow-sm"
                      : "bg-surface-container-lowest text-on-surface-variant ring-1 ring-outline-variant/30"
                  )}
                >
                  <FileText className="h-4 w-4" />
                  PDF
                </button>

                {/* NOUVEAU BOUTON PHOTO ACTIF */}
                <button
                  type="button"
                  disabled={extractingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-4 py-2 text-sm font-semibold text-on-surface-variant ring-1 ring-outline-variant/30 hover:ring-primary/40 hover:text-primary transition-all active:scale-95 disabled:opacity-50"
                >
                  {extractingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  <span>{extractingImage ? "Analyse en cours..." : "Photo"}</span>
                </button>
                
                {/* Champ invisible pour ouvrir la caméra ou la galerie */}
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </div>

              {/* Mode PDF */}
              {tab === "pdf" ? (
                <div className="mt-4 flex min-h-72 flex-1 flex-col justify-center rounded-3xl bg-surface-container-lowest p-6 text-center shadow-sm ring-1 ring-outline-variant/40">
                  {parsing ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="h-9 w-9 animate-spin text-primary" />
                      <p className="font-heading text-base font-semibold">Analyse du document...</p>
                      <p className="text-xs text-on-surface-variant">Extraction des chapitres, listes et tableaux</p>
                    </div>
                  ) : fileDoc ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary-fixed text-secondary">
                        <CheckCircle2 className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="font-heading text-lg font-bold">{fileDoc.fileName}</p>
                        <p className="text-xs text-on-surface-variant">
                          {fileDoc.blocks.length} blocs structurés · {chars.toLocaleString("fr-FR")} caractères
                        </p>
                      </div>

                      {structureIssues.length > 0 && (
                        <div className="mt-2 w-full max-w-sm text-left">
                          {structureIssues.map((issue, idx) => (
                            <p
                              key={idx}
                              className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-surface-container px-2.5 py-1.5 text-xs text-on-surface-variant"
                            >
                              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                              {issue.message}
                            </p>
                          ))}
                        </div>
                      )}

                      <label className="mt-3 flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary underline underline-offset-2">
                        <RefreshCw className="h-3.5 w-3.5" />
                        Changer de fichier
                        <input
                          type="file"
                          accept=".pdf,.docx,application/pdf"
                          className="sr-only"
                          onChange={(e) => handleFile(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-3 py-6">
                      <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-fixed text-primary shadow-sm">
                        <UploadCloud className="h-8 w-8" />
                      </div>
                      <div>
                        <p className="font-heading text-lg font-bold">Dépose ton PDF ou Word ici</p>
                        <p className="mt-0.5 text-xs text-on-surface-variant">Fichiers .pdf et .docx jusqu&apos;à 15 Mo</p>
                      </div>
                      <span className="mt-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-on-primary shadow-sm transition-transform active:scale-95">
                        Parcourir les fichiers
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.docx,application/pdf"
                        className="sr-only"
                        onChange={(e) => handleFile(e.target.files?.[0])}
                      />
                    </label>
                  )}
                </div>
              ) : (
                /* Mode Texte */
                <div className="mt-4 flex min-h-72 flex-1 flex-col rounded-3xl bg-surface-container-lowest p-3 shadow-sm ring-1 ring-outline-variant/40 focus-within:ring-2 focus-within:ring-primary">
                  <label htmlFor="course-text" className="sr-only">
                    Texte du cours
                  </label>
                  <textarea
                    id="course-text"
                    value={text}
                    onChange={(e) => {
                      setBlocks(undefined);
                      setFileDoc(null);
                      setText(e.target.value.slice(0, MAX_CHARS));
                    }}
                    placeholder="Colle ici le contenu de ton plan de cours : chapitres, parties, objectifs."
                    className="min-h-56 w-full flex-1 resize-none bg-transparent p-2 text-base leading-relaxed outline-none placeholder:text-on-surface-variant/60"
                  />
                  <div className="flex items-center justify-between gap-2 border-t border-outline-variant/30 px-2 pt-2.5">
                    <span
                      className={cn(
                        "text-xs font-medium",
                        chars >= MIN_CHARS ? "text-tertiary" : "text-on-surface-variant"
                      )}
                    >
                      {counter}
                    </span>
                    <div className="flex items-center gap-2">
                      {text.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setText("");
                            setBlocks(undefined);
                            setFileDoc(null);
                          }}
                          className="px-2 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
                        >
                          Effacer
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={pasteFromClipboard}
                        className="flex h-9 items-center gap-1.5 rounded-full bg-primary-fixed px-3.5 text-xs font-bold text-primary transition-transform active:scale-95"
                      >
                        <ClipboardPaste className="h-4 w-4" />
                        Coller
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 1 && (
            <>
              <h1 className={headline}>Comment s&apos;appelle ce cours ?</h1>
              <input
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setTitleTouched(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") next();
                }}
                maxLength={80}
                aria-label="Nom du cours"
                placeholder="Ex : Droit des obligations"
                className={cn(bigInput, "mt-8")}
              />
              <p className="mt-3 text-sm text-on-surface-variant">
                {!titleTouched && title
                  ? "Nom proposé d'après votre document. Modifie-le si besoin."
                  : "Tu le retrouveras dans Mes cours."}
              </p>
            </>
          )}

          {step === 2 && (
            <>
              <span className="text-xs font-bold uppercase tracking-wider text-primary">Prévisualisation</span>
              <h1 className={headline}>Vérifie le contenu</h1>
              <p className="mt-2 text-sm text-on-surface-variant">Les sommaires restent consultables mais n’auront pas de fiche ni de quiz. Corrige le classement avant de créer le planning.</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-primary/10 p-3"><strong className="block text-lg">{sections.filter((s) => s.kind === "pedagogical").length}</strong>Cours</div>
                <div className="rounded-xl bg-amber-500/10 p-3"><strong className="block text-lg">{sections.filter((s) => s.kind === "outline").length}</strong>Sommaires</div>
                <div className="rounded-xl bg-surface-container-high p-3"><strong className="block text-lg">{sections.filter((s) => s.kind === "excluded").length}</strong>Ignorés</div>
              </div>
              <div className="mt-4 max-h-[42dvh] space-y-3 overflow-y-auto pr-1">
                {sections.map((section, index) => (
                  <article key={section.id} className="rounded-2xl border border-outline-variant/30 bg-surface-container-lowest p-3">
                    <h2 className="font-semibold">{index + 1}. {section.title}</h2>
                    <p className="mt-1 text-xs text-on-surface-variant">{section.wordCount} mots · {section.reason}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {([ ["pedagogical", "Cours"], ["outline", "Sommaire"], ["excluded", "Ignorer"] ] as const).map(([kind, label]) => (
                        <button key={kind} type="button" aria-pressed={section.kind === kind} onClick={() => setSections((prev) => prev.map((item) => item.id === section.id ? { ...item, kind: kind as SectionKind } : item))} className={cn("rounded-lg px-3 py-2 text-xs font-semibold", section.kind === kind ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant")}>{label}</button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className={headline}>Pour quand est ton examen ?</h1>
              <p className="mb-3 mt-6 text-sm font-semibold text-on-surface-variant">Raccourcis</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_DATES.map((q) => {
                  const value = addDays(todayInLibreville(), q.days);
                  return (
                    <Chip key={q.days} selected={examDate === value} onClick={() => setExamDate(value)}>
                      {q.label}
                    </Chip>
                  );
                })}
              </div>
              <label htmlFor="exam-date" className="mb-2 mt-6 text-sm font-semibold text-on-surface-variant">
                Ou choisis la date exacte
              </label>
              <input
                id="exam-date"
                type="date"
                value={examDate}
                min={addDays(todayInLibreville(), 1)}
                max={addDays(todayInLibreville(), 400)}
                onChange={(e) => setExamDate(e.target.value)}
                className={cn(bigInput, "cursor-pointer")}
              />
              {dateOk && daysLeft !== null && (
                <div className="mt-5 flex items-center gap-4 rounded-3xl bg-secondary-fixed/70 p-4">
                  <span className="font-heading text-3xl font-bold text-secondary">J-{daysLeft}</span>
                  <span className="text-sm font-semibold text-on-secondary-fixed-variant">
                    {formatLongDate(examDate)}
                  </span>
                </div>
              )}
              {examDate && !dateOk && (
                <p role="alert" className="mt-4 rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
                  Choisis une date entre demain et dans 400 jours.
                </p>
              )}
            </>
          )}

          {step === 4 && (
            <>
              <h1 className={headline}>Quel rythme te convient ?</h1>

              <p className="mb-3 mt-6 text-sm font-semibold text-on-surface-variant">Sessions par semaine</p>
              <div className="flex flex-wrap gap-2">
                {RHYTHMS.map((n) => (
                  <Chip key={n} selected={perWeek === n} onClick={() => setPerWeek(n)}>
                    {n}
                  </Chip>
                ))}
              </div>

              <p className="mb-3 mt-6 text-sm font-semibold text-on-surface-variant">Durée d&apos;une session</p>
              <div className="flex flex-wrap gap-2">
                {DURATIONS.map((d) => (
                  <Chip
                    key={d.min}
                    selected={duration === d.min}
                    onClick={() => pickDuration(d.min, d.pro)}
                  >
                    {d.min} min
                    {d.pro && !isPro && (
                      <span className="rounded bg-secondary-container px-1.5 py-0.5 text-[10px] font-bold text-on-secondary">
                        PRO
                      </span>
                    )}
                  </Chip>
                ))}
              </div>
              {proNote && (
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-surface-container-high px-3 py-2.5 text-sm text-on-surface-variant">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                  <span>
                    Les sessions de 45 et 60 minutes font partie du plan Pro.{" "}
                    <Link
                      href="/dashboard/offres"
                      target="_blank"
                      className="font-semibold text-primary underline underline-offset-2"
                    >
                      Voir les offres
                    </Link>
                  </span>
                </p>
              )}

              {preview && (
                <section
                  aria-live="polite"
                  className="mt-7 rounded-3xl bg-surface-container-lowest p-5 shadow-sm ring-1 ring-outline-variant/30"
                >
                  <h2 className="font-heading text-lg font-semibold">Ton plan</h2>
                  {preview.ok ? (
                    <>
                      <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
                        <div className="rounded-2xl bg-primary-fixed px-2 py-3 text-on-primary-fixed">
                          <dd className="font-heading text-2xl font-bold">{preview.sections}</dd>
                          <dt className="text-xs font-semibold">sections</dt>
                        </div>
                        <div className="rounded-2xl bg-tertiary-fixed px-2 py-3 text-on-tertiary-fixed">
                          <dd className="font-heading text-2xl font-bold">{preview.tasks}</dd>
                          <dt className="text-xs font-semibold">tâches</dt>
                        </div>
                        <div className="rounded-2xl bg-secondary-fixed px-2 py-3 text-on-secondary-fixed-variant">
                          <dd className="font-heading text-2xl font-bold">{daysLeft}</dd>
                          <dt className="text-xs font-semibold">jours</dt>
                        </div>
                      </dl>
                      {preview.first && (
                        <p className="mt-3 text-sm text-on-surface-variant">
                          Première session le {formatShortDate(preview.first)}, examen le{" "}
                          {formatShortDate(examDate)}.
                        </p>
                      )}
                      {preview.warnings.map((w) => (
                        <p
                          key={w}
                          className="mt-3 flex items-start gap-2 rounded-xl bg-secondary-fixed/60 px-3 py-2 text-sm text-on-secondary-fixed-variant"
                        >
                          <Info className="mt-0.5 h-4 w-4 shrink-0" />
                          {WARNING_TEXT[w]}
                        </p>
                      ))}
                    </>
                  ) : (
                    <p className="mt-2 text-sm text-destructive">{preview.message}</p>
                  )}
                </section>
              )}
            </>
          )}
        </main>

        <footer className="pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
          {error && (
            <div role="alert" className="mb-3 flex flex-col gap-1.5 rounded-2xl bg-error-container p-3.5 text-sm text-destructive">
              <span className="font-semibold">{error}</span>
              {quotaHit && (
                <Link
                  href="/dashboard/offres"
                  target="_blank"
                  className="inline-flex w-fit items-center gap-1 font-bold text-primary underline underline-offset-2 hover:opacity-90"
                >
                  Voir les offres d&apos;abonnement →
                </Link>
              )}
            </div>
          )}

          {step < STEPS - 1 ? (
            <button
              onClick={next}
              disabled={!canContinue}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-on-primary shadow-lg shadow-primary/30 transition-all active:scale-[0.98] disabled:bg-primary/40 disabled:shadow-none"
            >
              Continuer
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <button
              onClick={submit}
              disabled={loading || !preview?.ok}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-on-primary shadow-lg shadow-primary/30 transition-all active:scale-[0.98] disabled:bg-primary/40 disabled:shadow-none"
            >
              {loading && <Loader2 className="h-5 w-5 animate-spin" />}
              {loading ? "Création du plan" : "Créer mon plan"}
            </button>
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
        </footer>
      </div>
    </div>
  );
}
