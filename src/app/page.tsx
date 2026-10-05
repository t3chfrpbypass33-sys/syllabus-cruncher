import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ClipboardPaste,
  Sparkles,
  Zap,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: ClipboardPaste,
    title: "Colle ton syllabus",
    text: "Copie le texte de ton plan de cours tel quel, sans mise en forme.",
  },
  {
    icon: Sparkles,
    title: "On le croque en 30 secondes",
    text: "Le contenu est découpé en micro-tâches de 15 à 30 minutes, réparties jusqu'à ton épreuve.",
  },
  {
    icon: CalendarCheck,
    title: "Tu coches, tu avances",
    text: "Chaque jour, tu sais exactement quoi réviser. Fini la page blanche.",
  },
];

const plans = [
  {
    name: "Gratuit",
    price: "0",
    tagline: "Pour tester la méthode",
    features: ["1 syllabus actif", "Export texte simple", "Branding Syllabus Cruncher"],
    cta: "Commencer gratuitement",
    highlight: false,
  },
  {
    name: "Pro",
    price: "2 500",
    tagline: "Pour un semestre chargé",
    features: [
      "5 syllabus actifs",
      "Export calendrier (.ics) Google / Apple",
      "Durée des sessions personnalisable",
    ],
    cta: "Choisir Pro",
    highlight: true,
  },
  {
    name: "Premium",
    price: "5 000",
    tagline: "Pour viser la mention",
    features: [
      "Syllabus illimités",
      "Quiz d'auto-évaluation",
      "Mode Focus (Pomodoro intégré)",
      "Statistiques de progression",
    ],
    cta: "Choisir Premium",
    highlight: false,
  },
];

const demoTasks = [
  { title: "Fiche chapitre 1 : Les sources du droit", min: 25, when: "Aujourd'hui", done: true },
  { title: "Lecture synthèse chapitre 2", min: 20, when: "Aujourd'hui", done: false },
  { title: "Quiz flash : vocabulaire juridique", min: 15, when: "Demain", done: false },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-surface text-on-surface">

      {/* Header */}
      <header className="sticky top-0 z-50 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.03)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-on-primary">
              <Zap className="h-4 w-4" />
            </span>
            <span className="font-heading text-lg font-semibold tracking-tight text-primary">
              Syllabus Cruncher
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "hidden sm:inline-flex"
              )}
            >
              Connexion
            </Link>
            <Link href="/signup" className={buttonVariants({ size: "sm" })}>
              Essayer gratuitement
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-5xl gap-10 px-4 pb-16 pt-12 md:grid-cols-2 md:items-center md:pt-20">
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-full bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed-variant">
              🇬🇦 Pensé pour les étudiants du Gabon
            </span>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">
              Transforme 50 pages de stress en un plan d&apos;action clair en{" "}
              <span className="text-primary">30 secondes</span>.
            </h1>
            <p className="text-base leading-relaxed text-on-surface-variant">
              Colle ton syllabus. Syllabus Cruncher le découpe en micro-tâches de
              15 à 30 minutes et les place dans ton calendrier jusqu&apos;à ton partiel.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-xl px-6")}
              >
                Croquer mon syllabus <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
              <Link
                href="#tarifs"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-12 rounded-xl px-6"
                )}
              >
                Voir les tarifs
              </Link>
            </div>
            <p className="text-xs text-on-surface-variant">
              Gratuit pour commencer. Paiement par Airtel Money, Moov Money ou carte.
            </p>
          </div>

          {/* Aperçu produit */}
          <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-lg ring-1 ring-outline-variant/40">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-heading text-base font-semibold">Droit Constitutionnel</span>
              <span className="rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] font-bold text-on-tertiary-fixed">
                Actif
              </span>
            </div>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface-container">
              <div className="h-full w-1/3 rounded-full bg-tertiary" />
            </div>
            <ul className="flex flex-col gap-2">
              {demoTasks.map((t) => (
                <li
                  key={t.title}
                  className="flex items-center gap-3 rounded-xl bg-surface-container-low p-3"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                      t.done
                        ? "bg-tertiary text-white"
                        : "bg-surface-container-high text-transparent"
                    }`}
                  >
                    <Check className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`truncate text-sm font-semibold ${
                        t.done ? "line-through opacity-50" : ""
                      }`}
                    >
                      {t.title}
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      ⏱️ {t.min} min · {t.when}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Comment ça marche */}
        <section className="bg-surface-container-low py-16">
          <div className="mx-auto max-w-5xl px-4">
            <h2 className="mb-8 text-3xl font-bold tracking-tight">
              Trois étapes, zéro procrastination
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <div
                  key={title}
                  className="rounded-2xl bg-surface-container-lowest p-5 shadow-sm"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-high text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-bold text-secondary">ÉTAPE {i + 1}</p>
                  <h3 className="mt-1 text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-on-surface-variant">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tarifs */}
        <section id="tarifs" className="mx-auto max-w-5xl px-4 py-16">
          <h2 className="text-3xl font-bold tracking-tight">Des prix d&apos;étudiant</h2>
          <p className="mb-8 mt-2 text-on-surface-variant">
            Sans engagement. Tu paies en FCFA avec ton Mobile Money.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`flex flex-col rounded-2xl bg-surface-container-lowest p-6 shadow-sm ${
                  p.highlight
                    ? "shadow-lg ring-2 ring-primary"
                    : "ring-1 ring-outline-variant/40"
                }`}
              >
                {p.highlight && (
                  <span className="mb-2 w-fit rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-bold text-on-secondary">
                    LE PLUS CHOISI
                  </span>
                )}
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <p className="text-sm text-on-surface-variant">{p.tagline}</p>
                <p className="my-4">
                  <span className="font-heading text-4xl font-bold">{p.price}</span>
                  <span className="text-sm text-on-surface-variant"> FCFA / mois</span>
                </p>
                <ul className="mb-6 flex flex-1 flex-col gap-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-tertiary" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ variant: p.highlight ? "default" : "outline" }),
                    "h-11 rounded-xl"
                  )}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant/40 py-8 text-center text-xs text-on-surface-variant">
        © {new Date().getFullYear()} Syllabus Cruncher · Fait au Gabon 🇬🇦
      </footer>
    </div>
  );
}