"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatFCFA, getPlan, priceFor, type Billing, type PaidPlanId } from "@/lib/plans";

export function UpgradeModal({
  planId,
  billing = "monthly",
  open,
  onOpenChange,
}: {
  planId: PaidPlanId;
  billing?: Billing;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const plan = getPlan(planId);
  const price = priceFor(plan, billing);

  function handleGoToCheckout() {
    onOpenChange(false);
    router.push(`/dashboard/paiement?plan=${planId}&billing=${billing}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Passer au Plan {plan.name}</DialogTitle>
          <DialogDescription>
            {billing === "annual"
              ? "Accès de 12 mois, avec 20 % de réduction."
              : "Accès de 30 jours, à renouveler quand tu veux."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl bg-surface-container-low p-4 dark:bg-slate-800/60">
          <p className="flex items-baseline gap-1">
            <span className="font-heading text-3xl font-bold text-primary">
              {formatFCFA(price.perMonth)}
            </span>
            <span className="text-xs font-semibold uppercase text-on-surface-variant">
              FCFA / mois
            </span>
          </p>
          {billing === "annual" && (
            <p className="mt-1 text-xs font-semibold text-tertiary">
              Facturé {formatFCFA(price.total)} FCFA pour 12 mois (tu économises{" "}
              {formatFCFA(price.savings)} FCFA)
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-1.5 text-xs text-on-surface-variant">
            {plan.features.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
          <p className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0 text-primary" />
            Airtel Money, Moov Money (Push USSD instantané)
          </p>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Paiement sécurisé via Singpay Gabon
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={handleGoToCheckout} className="bg-primary text-white">
            Payer {formatFCFA(price.total)} FCFA
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Bouton qui redirige directement vers la page de paiement personnalisée. */
export function UpgradeButton({
  planId = "pro",
  billing = "monthly",
  className,
  children,
}: {
  planId?: PaidPlanId;
  billing?: Billing;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={`/dashboard/paiement?plan=${planId}&billing=${billing}`}
      className={className}
    >
      {children}
    </Link>
  );
}
