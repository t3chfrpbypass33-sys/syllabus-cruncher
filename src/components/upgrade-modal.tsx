"use client";

import { useState } from "react";
import { CreditCard, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { startCheckout } from "@/lib/checkout";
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
  const plan = getPlan(planId);
  const price = priceFor(plan, billing);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(next: boolean) {
    if (loading) return;
    if (!next) setError(null);
    onOpenChange(next);
  }

  async function handleConfirm() {
    setLoading(true);
    setError(null);
    try {
      const { checkoutUrl } = await startCheckout(planId, billing);
      window.location.href = checkoutUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue. Réessaie.");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Passer au Plan {plan.name}</DialogTitle>
          <DialogDescription>
            {billing === "annual"
              ? "Accès de 12 mois, avec 20 % de réduction."
              : "Accès de 30 jours, à renouveler quand tu veux."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl bg-surface-container-low p-4">
          <p className="flex items-baseline gap-1">
            <span className="font-heading text-3xl font-bold text-primary">
              {formatFCFA(price.perMonth)}
            </span>
            <span className="text-sm text-on-surface-variant">FCFA / mois</span>
          </p>
          {billing === "annual" && (
            <p className="mt-1 text-xs font-semibold text-tertiary">
              Facturé {formatFCFA(price.total)} FCFA pour 12 mois (tu économises{" "}
              {formatFCFA(price.savings)} FCFA)
            </p>
          )}
          <ul className="mt-3 flex flex-col gap-1.5 text-sm">
            {plan.features.map((f) => (
              <li key={f}>• {f}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
          <p className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0" />
            Airtel Money, Moov Money
          </p>
          <p className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 shrink-0" />
            Carte bancaire
          </p>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Paiement sécurisé via Singpay
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-error-container px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={loading}>
            Annuler
          </Button>
          <Button onClick={handleConfirm} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Redirection..." : `Payer ${formatFCFA(price.total)} FCFA`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Bouton quelconque qui ouvre la modale (le style vient de className). */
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
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      <UpgradeModal planId={planId} billing={billing} open={open} onOpenChange={setOpen} />
    </>
  );
}