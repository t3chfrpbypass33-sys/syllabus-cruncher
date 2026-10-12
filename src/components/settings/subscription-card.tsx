import { Award, Crown, Info } from "lucide-react";
import { UpgradeButton } from "@/components/upgrade-modal";
import { formatFCFA, getPlan, type PaidPlanId, type PlanId } from "@/lib/plans";

export function SubscriptionCard({
  tier,
  expired,
  dateLabel,
  used,
  limit,
  daysLeft,
}: {
  tier: PlanId;
  expired: boolean;
  dateLabel: string | null;
  used: number;
  limit: number | null;
  daysLeft: number | null;
}) {
  const plan = getPlan(tier);
  const quota = (
    <p className="flex items-center justify-between text-sm">
      <span className="text-on-surface-variant">Syllabus actifs</span>
      <span className="font-bold">
        {used} / {limit ?? "illimités"}
      </span>
    </p>
  );

  const shell =
    "flex flex-col gap-3 rounded-3xl bg-surface-container-lowest p-4 shadow-sm ring-1 ring-outline-variant/30 md:p-5";

  if (tier === "free") {
    return (
      <section className={shell}>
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

  const renewSoon = daysLeft !== null && daysLeft <= 14;

  return (
    <section className={shell}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed text-primary">
            {tier === "premium" ? <Crown className="h-5 w-5" /> : <Award className="h-5 w-5" />}
          </span>
          <div className="flex flex-col">
            <h2 className="font-heading text-lg font-semibold leading-tight">Plan {plan.name}</h2>
            {dateLabel && <span className="text-xs text-on-surface-variant">Valable jusqu&apos;au {dateLabel}</span>}
          </div>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-tertiary-fixed px-2.5 py-1 text-[11px] font-bold text-on-tertiary-fixed">
          <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
          Actif
        </span>
      </div>

      {quota}

      {renewSoon ? (
        <>
          <p className="flex items-start gap-2 rounded-xl bg-secondary-fixed px-3 py-2 text-sm text-on-secondary-fixed-variant">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {daysLeft !== null && daysLeft > 0
              ? `Ton accès expire dans ${daysLeft} jour${daysLeft > 1 ? "s" : ""}.`
              : "Ton accès expire aujourd'hui."}
          </p>
          <UpgradeButton
            planId={tier as PaidPlanId}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-on-primary shadow-md transition-transform active:scale-[0.98]"
          >
            Prolonger mon accès
          </UpgradeButton>
        </>
      ) : (
        <UpgradeButton planId={tier as PaidPlanId} className="self-start text-xs font-semibold text-primary">
          Prolonger l&apos;abonnement
        </UpgradeButton>
      )}
    </section>
  );
}