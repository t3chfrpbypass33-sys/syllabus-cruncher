export const metadata = { title: "Conditions d'utilisation — Syllabus Cruncher" };

export default function CguPage() {
  return (
    <article className="flex flex-col gap-3">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Conditions d&apos;utilisation</h1>
      <p className="rounded-xl bg-secondary-fixed px-3 py-2 text-sm text-on-secondary-fixed-variant">
        Version provisoire pendant la bêta. Le texte définitif sera publié avant le lancement public.
      </p>
      <p className="text-on-surface-variant">
        {/* TODO : objet du service, comptes, abonnements prépayés (30 jours / 12 mois, sans renouvellement
        automatique), paiements via Singpay, politique de remboursement, suppression du compte, contact. */}
        Syllabus Cruncher t&apos;aide à transformer ton syllabus en plan de révision. Pour toute question,
        écris-nous depuis la page Paramètres.
      </p>
    </article>
  );
}