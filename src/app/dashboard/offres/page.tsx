import type { Metadata } from "next";
import { Award } from "lucide-react";
import { PricingCard } from "@/components/pricing-card";
import { UpgradeButton } from "@/components/upgrade-modal";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { plans } from "@/lib/plans";
import { plan as currentPlan } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Offres — Syllabus Cruncher" };

export default function OffresPage() {
  return (
    <>
      <div className="flex flex-col items-center gap-2 pt-2 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 text-xs font-semibold text-on-primary-fixed shadow-sm">
          <Award className="h-4 w-4 text-primary" />
          Investis dans tes mentions
        </span>
        <h1 className="font-heading text-[30px] font-bold leading-9 tracking-tight">
          Multiplie ta réussite académique
        </h1>
        <p className="max-w-xs text-sm text-on-surface-variant">
          Choisis la formule adaptée à ton rythme d&apos;études.
        </p>
      </div>

      <div className="mt-2 flex flex-col gap-6">
        {plans.map((p) => {
          const isCurrent = p.id === currentPlan.id;
          return (
            <PricingCard key={p.id} plan={p} current={isCurrent}>
              {p.id === "free" ? (
                <div className="rounded-xl bg-surface-container py-3 text-center text-sm font-semibold text-on-surface-variant">
                  {isCurrent ? "Ton plan actif" : "Plan de base"}
                </div>
              ) : (
                <UpgradeButton
                  planId={p.id}
                  className={cn(
                    buttonVariants({ variant: p.highlight ? "default" : "outline" }),
                    "h-12 w-full rounded-xl"
                  )}
                >
                  Passer au Plan {p.name}
                </UpgradeButton>
              )}
            </PricingCard>
          );
        })}
      </div>
    </>
  );
}