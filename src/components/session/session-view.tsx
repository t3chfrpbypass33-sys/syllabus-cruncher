"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
  Clock,
  Info,
  Loader2,
  Pause,
  Play,
  X,
} from "lucide-react";
import { setTaskStatus } from "@/app/dashboard/actions";
import { countWords, parseBlocks } from "@/lib/reading";
import { cn } from "@/lib/utils";
import { MathText } from "./math-text";


type Props = {
  taskId: string;
  courseTitle: string;
  sectionTitle: string;
  content: string;
  part: number | null;
  parts: number | null;
  minutes: number;
  position: number;
  count: number;
  alreadyDone: boolean;
  nextReadId: string | null;
};

/* Taille de police mémorisée sur l'appareil (sans écart serveur/navigateur) */
const FONT_KEY = "sc:font-size";
const SIZES = [14, 16, 18, 20];

function subscribeFont(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("sc-font-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("sc-font-change", callback);
  };
}
function readFont(): number {
  try {
    const v = Number(localStorage.getItem(FONT_KEY));
    return SIZES.includes(v) ? v : 16;
  } catch {
    return 16;
  }
}
function useFontSize(): [number, (n: number) => void] {
  const size = useSyncExternalStore(subscribeFont, readFont, () => 16);
  const set = (n: number) => {
    try {
      localStorage.setItem(FONT_KEY, String(n));
    } catch {
      /* stockage indisponible : on ignore */
    }
    window.dispatchEvent(new Event("sc-font-change"));
  };
  return [size, set];
}

const pad = (n: number) => n.toString().padStart(2, "0");
const fmtClock = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

export function SessionView(p: Props) {
  const router = useRouter();
  const [fontSize, setFontSize] = useFontSize();

  const [remaining, setRemaining] = useState(p.minutes * 60);
  const [running, setRunning] = useState(!p.alreadyDone);
  const [progress, setProgress] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // Minuteur calculé sur l'horloge : exact même si l'onglet est mis en veille
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + remaining * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) setRunning(false);
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  function updateProgress() {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max <= 0 ? 100 : Math.min(100, Math.round((el.scrollTop / max) * 100)));
  }
  useEffect(() => {
    updateProgress();
  }, []);

  function close() {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  }

  async function finish() {
    if (p.alreadyDone) {
      router.push("/dashboard/planning");
      return;
    }
    setFinishing(true);
    setError(null);
    const result = await setTaskStatus(p.taskId, true);
    if (result.error) {
      setError(result.error);
      setFinishing(false);
      return;
    }
    setRunning(false);
    setFinished(true);
    setFinishing(false);
  }

  const blocks = parseBlocks(p.content);
  const words = countWords(p.content);
  const empty = p.content.trim().length < 60;
  const textStyle = { fontSize, lineHeight: 1.65 } as const;
  const timeUp = remaining === 0;

  /* ---- Écran de fin ---- */
  if (finished) {
    return (
      <div className="fixed inset-0 z-60 flex flex-col items-center justify-center gap-4 bg-surface px-6 text-center text-on-surface">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-tertiary-fixed text-tertiary">
          <CircleCheck className="h-9 w-9" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight">Session terminée</h1>
          <p className="mt-1 text-sm text-on-surface-variant">Bravo, cette lecture est validée.</p>
        </div>
        <div className="flex w-full max-w-xs flex-col gap-2">
          {p.nextReadId && (
            <Link
              href={`/dashboard/session/${p.nextReadId}`}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md"
            >
              Prochaine lecture <ArrowRight className="h-4 w-4" />
            </Link>
          )}
          <Link
            href="/dashboard/planning"
            className="flex h-12 items-center justify-center rounded-xl bg-surface-container text-sm font-semibold"
          >
            Retour au planning
          </Link>
          <Link
            href="/dashboard"
            className="flex h-11 items-center justify-center text-sm font-semibold text-primary"
          >
            Tableau de bord
          </Link>
        </div>
      </div>
    );
  }

  /* ---- Lecture ---- */
  return (
    <div className="fixed inset-0 z-60 flex flex-col bg-surface text-on-surface">
      <header className="shrink-0 bg-surface-container-lowest/90 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-2 px-3">
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-primary">
              Session d&apos;étude • Tâche {p.position}/{p.count}
            </span>
            <h1 className="truncate font-heading text-base sm:text-lg font-semibold leading-tight">{p.courseTitle}</h1>
          </div>
          <button
            onClick={close}
            aria-label="Fermer la session"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="h-1 w-full bg-surface-container">
          <div
            className="h-full bg-primary transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <div ref={scroller} onScroll={updateProgress} className="flex-1 overflow-y-auto">
        {/* Barre d'outils */}
        <div className="sticky top-0 z-10 bg-surface/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2.5">
            <div className="flex items-center rounded-lg bg-surface-container-lowest p-0.5 shadow-sm">
              <span className="px-1.5 text-[11px] font-bold text-on-surface-variant">TT</span>
              {SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => setFontSize(s)}
                  aria-pressed={fontSize === s}
                  aria-label={`Taille du texte ${s}`}
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded text-xs font-semibold transition-all",
                    fontSize === s
                      ? "bg-primary font-bold text-on-primary shadow-sm"
                      : "text-on-surface-variant hover:text-primary"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex h-9 items-center gap-1.5 rounded-lg bg-surface-container-high px-2.5">
              <Clock className="h-4 w-4 text-on-surface-variant" />
              <span
                className={cn(
                  "text-sm font-bold tabular-nums",
                  timeUp ? "text-tertiary" : "text-primary"
                )}
              >
                {timeUp ? "Temps écoulé" : fmtClock(remaining)}
              </span>
              {!timeUp && !p.alreadyDone && (
                <button
                  onClick={() => setRunning((r) => !r)}
                  aria-label={running ? "Mettre en pause" : "Reprendre"}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-on-surface-variant hover:text-on-surface"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Contenu */}
        <article className="mx-auto flex max-w-2xl flex-col gap-4 px-3 sm:px-4 pb-8 pt-2 break-words max-w-full">
          <header className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-primary">
              <BookOpen className="h-4 w-4 shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Lecture{p.parts ? ` • Partie ${p.part}/${p.parts}` : ""}
              </span>
            </div>
            <h2 className="font-heading text-xl sm:text-2xl font-semibold leading-tight tracking-tight break-words">
              {p.sectionTitle}
            </h2>
          </header>

          {empty ? (
            <div className="flex items-start gap-2.5 rounded-xl bg-surface-container-high p-3.5 text-sm text-on-surface-variant">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
              <p>
                Ton syllabus ne contient que le titre de cette section, sans texte à lire. Étudie-la avec ton
                cours ou tes notes, puis termine la session.
              </p>
            </div>
          ) : (
            <>
              {words < 250 && (
                <div className="flex items-start gap-2.5 rounded-xl bg-surface-container-high p-3.5 text-sm text-on-surface-variant">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                  <p>
                    <span className="font-semibold text-secondary">Section courte ({words} mots).</span> C&apos;est
                    exactement le texte de ton syllabus pour cette section : rien n&apos;a été ajouté.
                  </p>
                </div>
              )}
              {blocks.map((b, i) => {
                if (b.type === "h") {
                  return (
                    <h3
                      key={i}
                      className="pt-3 font-heading font-semibold tracking-tight text-primary"
                      style={{
                        fontSize: fontSize + (b.level === 1 ? 4 : b.level === 2 ? 3 : 1),
                        lineHeight: 1.4,
                      }}
                    >
                      <MathText text={b.text} />
                    </h3>
                  );
                }

                if (b.type === "hr") {
                  return <hr key={i} className="my-4 border-surface-container-high" />;
                }

                if (b.type === "table") {
                  return (
                    <div
                      key={i}
                      className="my-3 overflow-x-auto rounded-xl border border-surface-container-high bg-surface-container-low p-2"
                    >
                      <table className="w-full border-collapse text-left text-sm" style={textStyle}>
                        {b.headers && b.headers.length > 0 && (
                          <thead>
                            <tr className="border-b border-surface-container-high bg-surface-container">
                              {b.headers.map((h, colIdx) => (
                                <th key={colIdx} className="px-3 py-2 font-semibold text-primary whitespace-nowrap">
                                  <MathText text={h} />
                                </th>
                              ))}
                            </tr>
                          </thead>
                        )}
                        <tbody>
                          {b.rows.map((row, rowIdx) => (
                            <tr
                              key={rowIdx}
                              className="border-b border-surface-container-high last:border-0 hover:bg-surface-container/50"
                            >
                              {row.map((cell, cellIdx) => (
                                <td key={cellIdx} className="px-3 py-2 whitespace-nowrap">
                                  <MathText text={cell} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                }

                if (b.type === "ul") {
                  return (
                    <ul key={i} className="list-disc space-y-1.5 pl-5" style={textStyle}>
                      {b.items.map((item, j) => (
                        <li key={j}>
                          <MathText text={item} />
                        </li>
                      ))}
                    </ul>
                  );
                }

                if (b.type === "ol") {
                  return (
                    <ol key={i} className="list-decimal space-y-1.5 pl-5" style={textStyle}>
                      {b.items.map((item, j) => (
                        <li key={j}>
                          <MathText text={item} />
                        </li>
                      ))}
                    </ol>
                  );
                }

                return (
                  <p key={i} style={textStyle}>
                    <MathText text={b.text} />
                  </p>
                );
              })}
            </>
          )}

          {/* Progression de lecture */}
          <div className="mt-2 flex flex-col gap-2 rounded-xl bg-surface-container p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-on-surface-variant">Progression de lecture</span>
              <span className="font-bold text-primary">{progress}% lu</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </article>
      </div>

      <footer className="shrink-0 bg-surface-container-lowest/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_20px_rgba(19,27,46,0.05)]">
        <div className="mx-auto flex max-w-2xl flex-col gap-2">
          {error && (
            <p role="alert" className="rounded-xl bg-error-container px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <button
            onClick={finish}
            disabled={finishing}
            className={cn(
              "flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold shadow-md transition-transform active:scale-[0.98] disabled:opacity-70",
              p.alreadyDone ? "bg-surface-container text-on-surface" : "bg-primary text-on-primary",
              timeUp && !p.alreadyDone && "animate-pulse"
            )}
          >
            {finishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {p.alreadyDone ? "Retour au planning" : "Terminer la session"}
          </button>
        </div>
      </footer>
    </div>
  );
}