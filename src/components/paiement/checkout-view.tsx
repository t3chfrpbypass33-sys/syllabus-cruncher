"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Check, 
  CheckCircle2, 
  Clock, 
  HelpCircle, 
  Loader2, 
  Lock, 
  Radio, 
  RefreshCw, 
  ShieldCheck, 
  Smartphone, 
  Sparkles, 
  Tag, 
  X,
  Zap
} from "lucide-react";
import { formatFCFA, getPlan, priceFor, type Billing, type PaidPlanId } from "@/lib/plans";
import { Button } from "@/components/ui/button";

type Operator = "airtel" | "moov";

interface CheckoutViewProps {
  initialPlanId: PaidPlanId;
  initialBilling: Billing;
  userEmail: string;
  customPrices?: {
    pro?: { monthly: number; annual: number };
    premium?: { monthly: number; annual: number };
  };
}

export function CheckoutView({
  initialPlanId,
  initialBilling,
  userEmail,
  customPrices,
}: CheckoutViewProps) {
  const router = useRouter();
  const [planId, setPlanId] = useState<PaidPlanId>(initialPlanId);
  const [billing, setBilling] = useState<Billing>(initialBilling);
  const [operator, setOperator] = useState<Operator>("airtel");
  const [rawPhone, setRawPhone] = useState("");
  
  // Code Promo
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    amountSaved: number;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [isPromoOpen, setIsPromoOpen] = useState(false);

  // État du paiement
  const [status, setStatus] = useState<"idle" | "submitting" | "waiting_ussd" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transactionRef, setTransactionRef] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(120);

  const plan = getPlan(planId);
  const basePrice = priceFor(plan, billing);
  const currentTotal = customPrices?.[planId]?.[billing] ?? basePrice.total;

  // Calcul du montant net
  let discountAmount = 0;
  if (appliedPromo) {
    if (appliedPromo.discountType === "percentage") {
      discountAmount = Math.round((currentTotal * appliedPromo.discountValue) / 100);
    } else {
      discountAmount = appliedPromo.discountValue;
    }
  }
  const finalTotal = Math.max(0, currentTotal - discountAmount);

  // Formatage gabonais (ex: 074 12 34 56)
  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
    let formatted = "";
    if (digits.length > 0) formatted += digits.slice(0, 3);
    if (digits.length > 3) formatted += " " + digits.slice(3, 5);
    if (digits.length > 5) formatted += " " + digits.slice(5, 7);
    if (digits.length > 7) formatted += " " + digits.slice(7, 9);
    setRawPhone(formatted);
  }

  const cleanDigits = rawPhone.replace(/\s+/g, "");
  const currentPrefix = cleanDigits.slice(0, 3);
  const isAirtelValid = ["074", "077", "076"].includes(currentPrefix);
  const isMoovValid = ["065", "062", "066"].includes(currentPrefix);

  // Synchronisation automatique de l'opérateur selon le numéro
  useEffect(() => {
    if (isAirtelValid && operator !== "airtel") setOperator("airtel");
    if (isMoovValid && operator !== "moov") setOperator("moov");
  }, [currentPrefix, isAirtelValid, isMoovValid, operator]);

  // Compte à rebours USSD
  useEffect(() => {
    if (status !== "waiting_ussd") return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setStatus("error");
          setErrorMessage("Délai d'autorisation dépassé. Réessayez ou vérifiez votre solde Mobile Money.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [status]);

  // Validation Code Promo
  async function handleApplyPromo() {
    if (!promoCodeInput.trim()) return;
    setIsValidatingPromo(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/promos/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCodeInput.trim(), planId, amount: currentTotal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Code promo invalide");
      setAppliedPromo(data);
      setPromoCodeInput("");
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : "Erreur lors de la validation");
    } finally {
      setIsValidatingPromo(false);
    }
  }

  // Déclenchement du Paiement
  async function handleSubmitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (cleanDigits.length < 8) {
      setErrorMessage("Veuillez entrer un numéro de téléphone valide à 8 ou 9 chiffres.");
      return;
    }

    setStatus("submitting");
    setErrorMessage(null);
    setCountdown(120);

    try {
      const res = await fetch("/api/payments/singpay/charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          billing,
          operator,
          phone: cleanDigits,
          promoCode: appliedPromo?.code,
          amount: finalTotal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec d'envoi du push USSD. Vérifiez votre numéro.");
      }

      // Si le code promo a rendu la commande 100% gratuite :
      if (data.freeUpgrade) {
        setStatus("success");
        setTimeout(() => {
          router.push("/dashboard?upgrade=success");
          router.refresh();
        }, 2000);
        return;
      }

      // Sinon, attente normale du push USSD sur le téléphone


      setTransactionRef(data.reference);
      setStatus("waiting_ussd");
      pollTransactionStatus(data.reference);
    } catch (err) {
      setStatus("error");
      setErrorMessage(err instanceof Error ? err.message : "Une erreur est survenue");
    }
  }

  // Polling temps réel
  function pollTransactionStatus(ref: string) {
    const poller = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/status/${ref}`);
        const data = await res.json();
        if (data.status === "success") {
          clearInterval(poller);
          setStatus("success");
          setTimeout(() => {
            router.push("/dashboard?upgrade=success");
            router.refresh();
          }, 2200);
        } else if (data.status === "failed") {
          clearInterval(poller);
          setStatus("error");
          setErrorMessage(data.message || "Paiement refusé ou annulé.");
        }
      } catch {
        // Continue de sonder
      }
    }, 3000);
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] dark:bg-[#0b0f19] text-[#131b2e] dark:text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
      {/* Halo d'ambiance supérieur */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-[25%] left-1/2 -translate-x-1/2 h-[500px] w-[900px] rounded-full bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Navigation & Header */}
        <div className="mb-8 flex items-center justify-between border-b border-slate-200/60 pb-5 dark:border-slate-800/60">
          <Link
            href="/dashboard/offres"
            className="group inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            Retour aux offres
          </Link>
          <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Paiement Sécurisé 256-bit</span>
          </div>
        </div>

        {/* ÉCRAN SUCCÈS */}
        {status === "success" && (
          <div className="rounded-3xl border border-emerald-500/30 bg-white/80 p-10 text-center shadow-2xl backdrop-blur-xl dark:border-emerald-500/20 dark:bg-slate-900/90">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 ring-8 ring-emerald-500/5">
              <CheckCircle2 className="h-10 w-10 animate-bounce" />
            </div>
            <h2 className="mt-6 font-heading text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Paiement Validé avec Succès !
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
              Votre compte est désormais activé avec le forfait <strong>{plan.name}</strong>.
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-600">
              <Sparkles className="h-4 w-4" />
              Redirection instantanée vers vos révisions...
            </div>
          </div>
        )}

        {/* ÉCRAN ATTENTE USSD */}
        {status === "waiting_ussd" && (
          <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-8 text-center shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/90 sm:p-12">
            <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
              <div className="absolute inset-0 animate-ping rounded-full bg-indigo-500/20 duration-1000" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white shadow-xl shadow-indigo-500/30">
                <Smartphone className="h-9 w-9" />
              </div>
            </div>

            <h2 className="mt-6 font-heading text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Validez la demande sur votre téléphone
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
              Un prompt de prélèvement de <strong className="text-indigo-600 dark:text-indigo-400">{formatFCFA(finalTotal)} FCFA</strong> a été envoyé au <strong>+241 {rawPhone}</strong> via {operator === "airtel" ? "Airtel Money" : "Moov Money"}.
            </p>

            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 text-left dark:border-indigo-950/60 dark:bg-indigo-950/20">
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  1
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  Déverrouillez votre écran : le message de confirmation USSD est apparu.
                </p>
              </div>
              <div className="mt-3 flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  2
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  Tapez votre <strong>code PIN secret</strong> pour valider l&apos;opération.
                </p>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-center gap-3 text-xs font-medium text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              <span>Attente de votre code PIN... Expire dans {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, "0")}</span>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="text-xs font-semibold text-slate-400 transition-colors hover:text-slate-600 hover:underline dark:hover:text-slate-200"
              >
                Changer de numéro ou annuler
              </button>
            </div>
          </div>
        )}

        {/* INTERFACE PRINCIPALE DE PAIEMENT */}
        {status !== "success" && status !== "waiting_ussd" && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            
            {/* RÉCAPITULATIF COMMANDE (Colonne Gauche) */}
            <div className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white/70 p-6 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/70 sm:p-8 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-5 dark:border-slate-800">
                  <div>
                    <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                      Formule
                    </span>
                    <h3 className="font-heading text-xl font-bold text-slate-900 dark:text-white">
                      Forfait {plan.name}
                    </h3>
                  </div>

                  {/* Toggle Mensuel / Annuel */}
                  <div className="flex rounded-full bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setBilling("monthly")}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                        billing === "monthly"
                          ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                          : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                      }`}
                    >
                      Mois
                    </button>
                    <button
                      type="button"
                      onClick={() => setBilling("annual")}
                      className={`relative rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                        billing === "annual"
                          ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                          : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                      }`}
                    >
                      An (-20%)
                    </button>
                  </div>
                </div>

                {/* Prix affiché */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-heading text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      {formatFCFA(finalTotal)}
                    </span>
                    <span className="text-xs font-bold uppercase text-slate-400">
                      FCFA {billing === "annual" ? "/ an" : "/ mois"}
                    </span>
                  </div>
                  {appliedPromo && (
                    <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      🎉 Réduction de {formatFCFA(discountAmount)} FCFA appliquée
                    </p>
                  )}
                  {billing === "annual" && !appliedPromo && (
                    <p className="mt-1 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      Économie de {formatFCFA(basePrice.savings)} FCFA incluse
                    </p>
                  )}
                </div>

                {/* Avantages inclus */}
                <div className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-slate-400">
                    Inclus avec votre accès
                  </span>
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                        <Check className="h-3 w-3" />
                      </div>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                {/* Code promo accordéon */}
                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                  {!isPromoOpen && !appliedPromo && (
                    <button
                      type="button"
                      onClick={() => setIsPromoOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <Tag className="h-3.5 w-3.5" />
                      Ajouter un code promo
                    </button>
                  )}

                  {(isPromoOpen || appliedPromo) && (
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span className="flex items-center gap-1.5">
                          <Tag className="h-3.5 w-3.5 text-indigo-500" />
                          Code Promotionnel
                        </span>
                        {appliedPromo && (
                          <button
                            type="button"
                            onClick={() => setAppliedPromo(null)}
                            className="text-red-500 hover:underline"
                          >
                            Retirer
                          </button>
                        )}
                      </div>

                      {appliedPromo ? (
                        <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          <span>Code {appliedPromo.code}</span>
                          <span>-{appliedPromo.discountType === "percentage" ? `${appliedPromo.discountValue}%` : `${formatFCFA(appliedPromo.discountValue)} FCFA`}</span>
                        </div>
                      ) : (
                        <div className="mt-2 flex gap-2">
                          <input
                            type="text"
                            placeholder="CODE PROMO"
                            value={promoCodeInput}
                            onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-wider focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={isValidatingPromo || !promoCodeInput.trim()}
                            onClick={handleApplyPromo}
                            className="rounded-xl px-4 text-xs font-bold"
                          >
                            {isValidatingPromo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Appliquer"}
                          </Button>
                        </div>
                      )}
                      {promoError && <p className="mt-1.5 text-[11px] text-red-500">{promoError}</p>}
                    </div>
                  )}
                </div>
              </div>

              {/* Pied de réassurance */}
              <div className="mt-8 border-t border-slate-100 pt-5 text-[11px] text-slate-400 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span>Activation automatique dès saisie de votre PIN</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                  <span>Sans engagement : renouvellement manuel libre</span>
                </div>
              </div>
            </div>

            {/* FORMULAIRE PAIEMENT (Colonne Droite) */}
            <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/90 sm:p-8 lg:col-span-7">
              <h2 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                Règlement par Mobile Money
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Paiement direct sécurisé disponible sur tous les réseaux au Gabon.
              </p>

              <form onSubmit={handleSubmitPayment} className="mt-6 space-y-6">
                
                {/* Sélecteur Opérateur Visuel */}
                <div className="grid grid-cols-2 gap-3.5">
                  
                  {/* Option Airtel */}
                  <div
                    onClick={() => setOperator("airtel")}
                    className={`relative cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                      operator === "airtel"
                        ? "border-red-500 bg-red-50/50 shadow-md shadow-red-500/5 dark:bg-red-950/20"
                        : "border-slate-200/80 hover:border-slate-300 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-red-500" />
                        <span className="font-heading text-sm font-bold text-red-600 dark:text-red-400">
                          Airtel Money
                        </span>
                      </div>
                      {operator === "airtel" && <Check className="h-4 w-4 text-red-500" />}
                    </div>
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      074 • 077 • 076
                    </p>
                  </div>

                  {/* Option Moov */}
                  <div
                    onClick={() => setOperator("moov")}
                    className={`relative cursor-pointer rounded-2xl border-2 p-4 transition-all ${
                      operator === "moov"
                        ? "border-blue-500 bg-blue-50/50 shadow-md shadow-blue-500/5 dark:bg-blue-950/20"
                        : "border-slate-200/80 hover:border-slate-300 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-blue-500" />
                        <span className="font-heading text-sm font-bold text-blue-600 dark:text-blue-400">
                          Moov Money
                        </span>
                      </div>
                      {operator === "moov" && <Check className="h-4 w-4 text-blue-500" />}
                    </div>
                    <p className="mt-2 text-[11px] font-medium text-slate-500">
                      065 • 062 • 066
                    </p>
                  </div>
                </div>

                {/* Champ Numéro Téléphone */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Numéro de téléphone ({operator === "airtel" ? "Airtel" : "Moov"})
                  </label>
                  <div className="relative flex items-center rounded-2xl border border-slate-200 bg-slate-50/50 shadow-inner transition-colors focus-within:border-indigo-500 focus-within:bg-white dark:border-slate-700 dark:bg-slate-800/50 dark:focus-within:bg-slate-800">
                    <div className="flex items-center gap-1.5 border-r border-slate-200/80 px-3.5 py-3 dark:border-slate-700">
                      <span className="text-base">🇬🇦</span>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">+241</span>
                    </div>
                    <input
                      type="tel"
                      required
                      placeholder={operator === "airtel" ? "074 12 34 56" : "065 12 34 56"}
                      value={rawPhone}
                      onChange={handlePhoneChange}
                      className="w-full bg-transparent px-4 py-3 text-base font-semibold tracking-wider text-slate-900 placeholder:text-slate-300 focus:outline-none dark:text-white dark:placeholder:text-slate-600"
                    />
                  </div>
                  {cleanDigits.length >= 3 && !isAirtelValid && !isMoovValid && (
                    <p className="mt-1.5 text-xs text-amber-600">
                      Vérifiez le préfixe : Airtel commence par 074/077/076, Moov par 065/062/066.
                    </p>
                  )}
                </div>

                {/* Email de réception du reçu */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Confirmation & Facture
                  </label>
                  <div className="flex items-center rounded-2xl border border-slate-200/60 bg-slate-100/50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/30">
                    <span>{userEmail}</span>
                  </div>
                </div>

                {/* Message d'erreur */}
                {errorMessage && (
                  <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-3.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {errorMessage}
                  </div>
                )}

                {/* CTA Bouton de Paiement */}
                <Button
                  type="submit"
                  disabled={status === "submitting" || cleanDigits.length < 8}
                  className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 py-6 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition-all hover:shadow-indigo-500/40 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                >
                  {status === "submitting" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Envoi de l&apos;invite sur votre téléphone...
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Payer {formatFCFA(finalTotal)} FCFA par Mobile Money
                    </>
                  )}
                </Button>

                <div className="flex items-center justify-center gap-3 text-center text-[11px] text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Aucun débit sans saisie préalable de votre code PIN personnel</span>
                </div>
              </form>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
