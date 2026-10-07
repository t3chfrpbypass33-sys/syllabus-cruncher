import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFCFA, type Plan } from "@/lib/plans";

export function PricingCard({
  plan,
  current = false,
  children,
}: {
  plan: Plan;
  current?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl bg-surface-container-lowest p-6",
        plan.highlight ? "shadow-lg ring-2 ring-primary" : "shadow-sm ring-1 ring-outline-variant/40"
      )}
    >
      {plan.highlight && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-[10px] font-bold tracking-wider text-on-primary shadow-md">
          LE PLUS CHOISI
        </span>
      )}

      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-xl font-semibold">Plan {plan.name}</h3>
          <p className="text-sm text-on-surface-variant">{plan.tagline}</p>
        </div>
        {current && (
          <span className="shrink-0 rounded-full bg-surface-container px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-surface-variant">
            Formule actuelle
          </span>
        )}
        {plan.comingSoon && (
          <span className="shrink-0 rounded-full bg-secondary-fixed px-2.5 py-1 text-[10px] font-bold tracking-wider text-on-secondary-fixed">
            Bientôt
          </span>
        )}
      </div>

      <p className="my-4 flex items-baseline gap-1">
        <span className="font-heading text-4xl font-bold">{formatFCFA(plan.price)}</span>
        <span className="text-sm text-on-surface-variant">
          {plan.price === 0
            ? "FCFA · toujours gratuit"
            : plan.comingSoon
              ? "FCFA / mois · prix prévu"
              : "FCFA / mois"}
        </span>
      </p>

      <ul className="flex flex-1 flex-col gap-2">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-tertiary" />
            {f}
          </li>
        ))}
      </ul>

      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}