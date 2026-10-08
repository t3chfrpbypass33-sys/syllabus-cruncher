import { Award, CalendarClock, Info } from "lucide-react";
import { UpgradeButton } from "@/components/upgrade-modal";
import { formatFCFA, getPlan, type PaidPlanId, type PlanId } from "@/lib/plans";

export function SubscriptionCard({
  tier,
  expired,
  dateLabel,
  used,
  limit,
}: {
  tier: PlanId;
  expired: boolean;
  dateLabel: string | null;
  used: number;
  limit: number | null;
}) {
  const plan = getPlan(tier);
  const quota = (
    <p className="flex items-center justify-between text-sm">
      <span>Syllabus actifs</span>
      <span className="font-bold">
        {used} / {limit ?? "illimités"}
      </span>
    </p>
  );

  if (tier === "free") {
    return (
      <section className="flex flex-col gap-3 rounded-2xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold">Plan Gratuit</h2>
          <span className="rounded-full bg-surface-container px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-surface-variant">
            Formule actuelle
          </span>
        </div>
        {expired && dateLabel && (
          <p className="flex items-start gap-2 rounded-xl bg-secondary-fixed px-3 py-2 text-sm text-on-secondary-fixed-variant">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            Ton abonnement a expiré le {dateLabel}. Tes données sont conservées.
          </p>
        )}
        {quota}
        <UpgradeButton
          planId="pro"
          className="flex h-12 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.98]"
        >
          {expired ? "Reprendre le Plan Pro" : "Passer au Plan Pro"} · {formatFCFA(getPlan("pro").price)} FCFA / mois
        </UpgradeButton>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-linear-to-br from-primary to-primary-container p-4 text-on-primary shadow-lg shadow-primary/20">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">Plan {plan.name}</span>
            <span className="flex items-center gap-1 rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] font-bold text-on-tertiary-fixed">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-tertiary" /> Actif
            </span>
          </div>
          <p className="mt-1 flex items-baseline gap-1">
            <span className="font-heading text-3xl font-bold">{formatFCFA(plan.price)}</span>
            <span className="text-xs opacity-90">FCFA / mois</span>
          </p>
        </div>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
          <Award className="h-5 w-5" />
        </span>
      </div>
      {dateLabel && (
        <p className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm">
          <CalendarClock className="h-4 w-4 shrink-0" />
          Ton accès {plan.name} expire le {dateLabel}
        </p>
      )}
      <div className="rounded-lg bg-white/10 px-3 py-2">{quota}</div>
      <UpgradeButton
        planId={tier as PaidPlanId}
        className="flex h-11 w-full items-center justify-center rounded-xl bg-white text-sm font-semibold text-primary transition-transform active:scale-[0.98]"
      >
        Prolonger mon accès
      </UpgradeButton>
    </section>
  );
}