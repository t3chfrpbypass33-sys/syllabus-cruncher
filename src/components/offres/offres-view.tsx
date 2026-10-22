"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  BadgeCheck,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  CreditCard,
  Gem,
  GraduationCap,
  Info,
  Lock,
  Star,
  Zap,
  Crown,
  type LucideIcon,
} from "lucide-react";
import { UpgradeButton } from "@/components/upgrade-modal";
import { cn } from "@/lib/utils";
import { formatFCFA, getPlan, priceFor, type Billing, type PlanId } from "@/lib/plans";
import { WAITLIST_URL } from "@/lib/config";

const faq = [
  {
    q: "Puis-je changer d'offre à tout moment ?",
    a: "Oui, tu peux passer à une formule supérieure quand tu veux. Ton accès dure la période payée (30 jours ou 12 mois) et tes données restent conservées.",
  },
  {
    q: "Comment payer avec Airtel Money ou Moov Money ?",
    a: "À la confirmation, tu es redirigé vers la page de paiement sécurisée Singpay : choisis ton opérateur, puis valide le paiement sur ton téléphone.",
  },
  {
    q: "Que se passe-t-il si mon abonnement expire ?",
    a: "Ton compte repasse automatiquement sur le Plan Gratuit (1 syllabus actif). Tes données et ton historique de sessions sont conservés.",
  },
];

function Feature({
  icon: Icon,
  iconClass,
  bold,
  children,
}: {
  icon: LucideIcon;
  iconClass: string;
  bold?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", iconClass)} />
      <span className={cn("text-sm", bold && "font-bold")}>{children}</span>
    </li>
  );
}

export function OffresView({
  currentPlanId,
  customPrices,
}: {
  currentPlanId: PlanId;
  customPrices?: { pro: number; premium: number };
}) {
  const [billing, setBilling] = useState<Billing>("monthly");

  // Tarification Pro dynamique ou par défaut
  const proMonthly = customPrices?.pro ?? getPlan("pro").price;
  const pro =
    billing === "monthly"
      ? { perMonth: proMonthly, total: proMonthly, savings: 0 }
      : {
          perMonth: Math.round(proMonthly * 0.8),
          total: Math.round(proMonthly * 12 * 0.8),
          savings: Math.round(proMonthly * 12 * 0.2),
        };

  // Tarification Premium dynamique ou par défaut
  const premiumMonthly = customPrices?.premium ?? getPlan("premium").price;

  const annualText = (p: typeof pro) =>
    `Facturé ${formatFCFA(p.total)} FCFA / an (Économisez ${formatFCFA(p.savings)} FCFA)`;

  if (currentPlanId === "premium") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 rounded-3xl bg-surface-container-lowest p-8 text-center shadow-sm ring-1 ring-outline-variant/30">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary-fixed text-secondary">
          <Crown className="h-7 w-7" />
        </span>
        <h1 className="font-heading text-2xl font-bold tracking-tight">Tu es Premium</h1>
        <p className="max-w-sm text-sm text-on-surface-variant">
          Ton abonnement est actif : syllabus illimités et accès à toutes les fonctions Premium disponibles.
        </p>
        <Link
          href="/dashboard/settings"
          className="mt-1 flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-on-primary shadow-md"
        >
          Gérer mon abonnement
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* Bandeau + bascule */}
      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-on-primary-fixed shadow-sm">
          <Award className="h-4 w-4 text-primary" />
          Investis dans tes mentions
        </span>
        <h1 className="font-heading text-[30px] font-bold leading-9 tracking-tight">
          Multiplie ta réussite académique
        </h1>
        <p className="max-w-xs text-sm text-on-surface-variant">
          Choisis la formule adaptée à ton rythme d&apos;études universitaires.
        </p>
        <div className="mt-2 flex items-center rounded-xl bg-surface-container-high p-1 shadow-inner">
          <button
            onClick={() => setBilling("monthly")}
            aria-pressed={billing === "monthly"}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-semibold transition-all",
              billing === "monthly"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant"
            )}
          >
            Mensuel
          </button>
          <button
            onClick={() => setBilling("annual")}
            aria-pressed={billing === "annual"}
            className={cn(
              "flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-all",
              billing === "annual"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant"
            )}
          >
            Annuel
            <span className="rounded-full bg-secondary-container px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-secondary shadow-sm">
              -20%
            </span>
          </button>
        </div>
      </div>

      {/* Cartes */}
      <div className="flex flex-col gap-4">
        {/* Gratuit */}
        <div className="flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1 text-on-surface-variant">
                <GraduationCap className="h-5 w-5" />
                <span className="font-heading text-lg font-semibold text-on-surface">
                  Plan Gratuit
                </span>
              </div>
              <p className="mt-0.5 text-xs text-on-surface-variant">Pour découvrir la méthode</p>
            </div>
            {currentPlanId === "free" && (
              <span className="shrink-0 rounded-full bg-surface-container px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-surface-variant">
                Formule actuelle
              </span>
            )}
          </div>
          <p className="flex items-baseline gap-1">
            <span className="font-heading text-4xl font-bold leading-10">0</span>
            <span className="text-sm font-semibold text-on-surface-variant">
              FCFA / toujours gratuit
            </span>
          </p>
          <ul className="flex flex-col gap-2.5 pt-1">
            <Feature icon={CircleCheck} iconClass="text-tertiary">
              1 syllabus actif à la fois
            </Feature>
            <Feature icon={CircleCheck} iconClass="text-tertiary">
              Découpage en micro-tâches standard
            </Feature>
            <Feature icon={CircleCheck} iconClass="text-tertiary">
              Export texte brut (copier-coller)
            </Feature>
            <Feature icon={CircleCheck} iconClass="text-tertiary">
              Interface et calendrier de base
            </Feature>
            <li className="flex items-start gap-2.5 text-on-surface-variant">
              <Info className="mt-0.5 h-5 w-5 shrink-0" />
              <span className="text-xs">Branding « Syllabus Cruncher » discret</span>
            </li>
          </ul>
          <div className="rounded-xl bg-surface-container py-3 text-center text-sm font-semibold text-on-surface-variant">
            {currentPlanId === "free" ? "Ton plan actif" : "Plan de base"}
          </div>
        </div>

        {/* Pro */}
        <div className="relative mt-3 flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-5 shadow-xl shadow-primary/10">
          <span className="absolute -top-3 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-primary px-3.5 py-1 text-[10px] font-bold tracking-wider text-on-primary shadow-md">
            <Star className="h-3 w-3" fill="currentColor" />
            Le choix des étudiants majeurs
          </span>
          <div className="flex items-start justify-between gap-2 pt-2">
            <div>
              <div className="inline-flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-fixed text-primary">
                  <Zap className="h-4 w-4" fill="currentColor" />
                </span>
                <span className="font-heading text-lg font-semibold text-primary">Plan Pro</span>
              </div>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Optimisation complète du semestre
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-surface-container-high px-2 py-0.5 text-[10px] font-bold tracking-wider text-primary">
              Populaire
            </span>
          </div>
          <p className="flex items-baseline gap-1">
            <span className="font-heading text-4xl font-bold leading-10 text-primary">
              {formatFCFA(pro.perMonth)}
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold">FCFA</span>
              <span className="text-[10px] font-bold tracking-wider text-on-surface-variant">
                / mois
              </span>
            </span>
          </p>
          <p className="-mt-2 text-[10px] font-bold tracking-wider text-tertiary-container">
            {billing === "annual" ? annualText(pro) : "Facturation flexible mensuelle"}
          </p>
          <ul className="flex flex-col gap-2.5 pt-1">
            <Feature icon={BadgeCheck} iconClass="text-primary" bold>
              Jusqu&apos;à 5 syllabus simultanés
            </Feature>
            <Feature icon={BadgeCheck} iconClass="text-primary">
              Export calendrier synchro (Google, Apple, Outlook)
            </Feature>
            <Feature icon={BadgeCheck} iconClass="text-primary">
              Durée des sessions personnalisable
            </Feature>
          </ul>
          <UpgradeButton
            planId="pro"
            billing={billing}
            customPrice={proMonthly}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-lg shadow-primary/25 transition-transform active:scale-[0.98]"
          >
            Passer au Plan Pro
          </UpgradeButton>
        </div>

        {/* Premium */}
        <div className="flex flex-col gap-4 rounded-2xl bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5">
                <Gem className="h-5 w-5 text-secondary-container" />
                <span className="font-heading text-lg font-semibold">Plan Premium</span>
              </div>
              <p className="mt-0.5 text-xs text-on-surface-variant">
                Excellence &amp; révisions boostées
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-secondary-fixed px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-secondary-fixed">
              Bientôt
            </span>
          </div>
          <p className="flex items-baseline gap-1">
            <span className="font-heading text-4xl font-bold leading-10">
              {formatFCFA(premiumMonthly)}
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold">FCFA</span>
              <span className="text-[10px] font-bold tracking-wider text-on-surface-variant">
                / mois · prix prévu
              </span>
            </span>
          </p>
          <p className="-mt-2 text-[10px] font-bold tracking-wider text-secondary">
            Fonctionnalités en préparation
          </p>
          <ul className="flex flex-col gap-2.5 pt-1">
            <Feature icon={Gem} iconClass="text-secondary-container" bold>
              Syllabus ILLIMITÉS simultanés
            </Feature>
            <Feature icon={Gem} iconClass="text-secondary-container">
              Quiz d&apos;auto-évaluation générés depuis ton cours
            </Feature>
            <Feature icon={Gem} iconClass="text-secondary-container">
              Mode Focus : Pomodoro intégré
            </Feature>
            <Feature icon={Gem} iconClass="text-secondary-container">
              Statistiques de progression
            </Feature>
          </ul>
          <a
            href={WAITLIST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface-container text-sm font-semibold text-on-surface transition-transform active:scale-[0.98]"
          >
            Me prévenir de la sortie
          </a>
        </div>
      </div>

      {/* Paiements */}
      <div className="flex flex-col gap-3 rounded-2xl bg-surface-container-low p-4">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 text-tertiary" />
          <span className="text-sm font-semibold">Paiements 100% sécurisés &amp; locaux</span>
        </div>
        <p className="text-xs text-on-surface-variant">
          Paiement via Mobile Money (Airtel Money, Moov Money) et carte bancaire, avec Singpay.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="flex items-center gap-1.5 rounded-lg bg-surface-container-lowest px-2.5 py-1 text-[10px] font-bold tracking-wider shadow-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive" />
            Airtel Money
          </span>
          <span className="flex items-center gap-1.5 rounded-lg bg-surface-container-lowest px-2.5 py-1 text-[10px] font-bold tracking-wider shadow-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            Moov Money
          </span>
          <span className="flex items-center gap-1.5 rounded-lg bg-surface-container-lowest px-2.5 py-1 text-[10px] font-bold tracking-wider shadow-sm">
            <CreditCard className="h-3.5 w-3.5 text-on-surface-variant" />
            Carte bancaire
          </span>
        </div>
      </div>

      {/* FAQ */}
      <div className="flex flex-col gap-2 pt-2">
        <div className="flex items-center gap-1.5">
          <CircleHelp className="h-5 w-5 text-primary" />
          <h2 className="font-heading text-lg font-semibold">Questions fréquentes</h2>
        </div>
        {faq.map((item, i) => (
          <details
            key={item.q}
            open={i === 0}
            className="group overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm"
          >
            <summary className="flex cursor-pointer list-none select-none items-center justify-between gap-2 p-4 [&::-webkit-details-marker]:hidden">
              <span className="text-sm font-semibold">{item.q}</span>
              <ChevronDown className="h-5 w-5 shrink-0 text-on-surface-variant transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-4 pb-4 pt-1 text-xs text-on-surface-variant">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
