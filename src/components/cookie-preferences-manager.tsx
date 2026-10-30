"use client";
import { useEffect, useState } from "react";
import { getConsent, saveConsent } from "@/lib/analytics";
export function CookiePreferencesManager() {
  const [analytics, setAnalytics] = useState(false);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => { setAnalytics(Boolean(getConsent()?.analytics)); setReady(true); }, 0); return () => window.clearTimeout(id); }, []);
  const save = () => { saveConsent(analytics); setSaved(true); window.setTimeout(() => setSaved(false), 2500); };
  return <div className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-5">
    <div className="flex items-center justify-between gap-4"><div><p className="font-semibold text-on-surface">Mesure d’audience Google Analytics</p><p className="mt-1 text-xs text-on-surface-variant">Facultative. Désactivée tant que tu ne l’actives pas.</p></div><button type="button" role="switch" aria-label="Autoriser Google Analytics" aria-checked={analytics} disabled={!ready} onClick={() => setAnalytics(v => !v)} className={`relative h-7 w-12 rounded-full transition ${analytics ? "bg-primary" : "bg-outline-variant"}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${analytics ? "left-6" : "left-1"}`} /></button></div>
    <button type="button" onClick={save} disabled={!ready} className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary">{saved ? "Préférences enregistrées" : "Enregistrer mes choix"}</button>
  </div>;
}
