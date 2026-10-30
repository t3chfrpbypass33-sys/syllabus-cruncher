import type { Metadata } from "next";
import { CookiePreferencesManager } from "@/components/cookie-preferences-manager";
export const metadata: Metadata = { title: "Gestion des cookies — Syllabus Cruncher", description: "Gestion des préférences de mesure d’audience." };
export default function CookiesPage() {
  return <article className="flex flex-col gap-6 text-sm leading-relaxed text-on-surface-variant">
    <header><span className="text-xs font-bold uppercase tracking-wider text-primary">Préférences</span><h1 className="mt-1 font-heading text-3xl font-bold text-on-surface">Cookies et mesure d’audience</h1><p className="mt-2">Cette page permet de modifier le choix concernant la mesure d’audience facultative.</p></header>
    <CookiePreferencesManager />
    <section className="space-y-2"><h2 className="font-heading text-lg font-semibold text-on-surface">À valider avant publication</h2><p>La liste réelle des traceurs, leur durée, les éventuels transferts, le responsable du traitement, l’autorité compétente et les obligations applicables dépendent de la configuration réelle et du territoire des utilisateurs.</p><p className="rounded-xl bg-amber-500/10 p-3 text-xs">Google Analytics reste inactif tant qu’un identifiant de mesure n’est pas configuré et que la personne n’a pas accepté la mesure d’audience.</p></section>
  </article>;
}
