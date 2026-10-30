"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Cookie } from "lucide-react";
import { getConsent, saveConsent } from "@/lib/analytics";
export function CookieConsentBanner() {
  const [show, setShow] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setShow(!getConsent()), 0); return () => window.clearTimeout(id); }, []);
  if (!show) return null;
  const choose = (analytics: boolean) => { saveConsent(analytics); setShow(false); };
  return <div role="region" aria-label="Préférences de mesure d’audience" className="fixed inset-x-3 bottom-3 z-[100] sm:left-auto sm:right-4 sm:max-w-md">
    <div className="rounded-3xl border border-outline-variant/30 bg-surface-container-lowest p-5 shadow-2xl">
      <div className="flex gap-3"><Cookie className="mt-1 h-5 w-5 shrink-0 text-primary"/><div><h2 className="font-semibold text-on-surface">Choix de confidentialité</h2><p className="mt-1 text-xs leading-relaxed text-on-surface-variant">Les éléments nécessaires au fonctionnement du compte restent actifs. La mesure Google Analytics ne se lance qu’avec ton accord. Tu peux modifier ton choix à tout moment.</p></div></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><Link href="/cookies" className="text-xs font-semibold text-primary underline">Détails et réglages</Link><div className="flex gap-2"><button type="button" onClick={() => choose(false)} className="rounded-full bg-surface-container-high px-4 py-2 text-xs font-semibold">Refuser</button><button type="button" onClick={() => choose(true)} className="flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary"><Check className="h-3.5 w-3.5"/>Accepter</button></div></div>
    </div>
  </div>;
}
