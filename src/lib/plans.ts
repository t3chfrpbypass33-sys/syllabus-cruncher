export type PlanId = "free" | "pro" | "premium";
export type PaidPlanId = Exclude<PlanId, "free">;

export type Plan = {
  id: PlanId;
  name: string;
  price: number; // FCFA / mois
  tagline: string;
  features: string[];
  highlight?: boolean;
  comingSoon?: boolean;
};

export const plans: Plan[] = [
  {
    id: "free",
    name: "Gratuit",
    price: 0,
    tagline: "Pour découvrir la méthode",
    features: ["1 syllabus actif", "Export texte simple", "Branding Syllabus Cruncher visible"],
  },
  {
    id: "pro",
    name: "Pro",
    price: 2500,
    tagline: "Pour un semestre chargé",
    highlight: true,
    features: [
      "5 syllabus actifs",
      "Export calendrier (.ics) Google / Apple",
      "Durée des sessions personnalisable",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    price: 5000,
    tagline: "Pour viser la mention",
    features: [
      "Syllabus illimités",
      "Quiz d'auto-évaluation",
      "Mode Focus (Pomodoro intégré)",
      "Statistiques de progression",
    ],
    comingSoon: true,
  },
];

export function getPlan(id: PlanId): Plan {
  return plans.find((p) => p.id === id)!;
}

/** 2500 -> "2 500" (espace insécable) */
export function formatFCFA(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
}

export type Billing = "monthly" | "annual";
export const ANNUAL_DISCOUNT = 0.2;

export function priceFor(plan: Plan, billing: Billing) {
  if (billing === "monthly") {
    return { perMonth: plan.price, total: plan.price, savings: 0 };
  }
  const full = plan.price * 12;
  const total = Math.round(full * (1 - ANNUAL_DISCOUNT));
  return { perMonth: Math.round(total / 12), total, savings: full - total };
}