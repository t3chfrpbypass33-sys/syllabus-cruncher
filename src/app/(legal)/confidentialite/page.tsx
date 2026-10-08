export const metadata = { title: "Confidentialité — Syllabus Cruncher" };

export default function ConfidentialitePage() {
  return (
    <article className="flex flex-col gap-3">
      <h1 className="font-heading text-3xl font-bold tracking-tight">Politique de confidentialité</h1>
      <p className="rounded-xl bg-secondary-fixed px-3 py-2 text-sm text-on-secondary-fixed-variant">
        Version provisoire pendant la bêta. Le texte définitif sera publié avant le lancement public.
      </p>
      <p className="text-on-surface-variant">
        {/* TODO : données collectées (nom, e-mail, filière, établissement, texte des syllabus), hébergement
        (Supabase), traitement par un fournisseur d'IA si utilisé, paiement (Singpay), durée de conservation,
        droits d'accès / suppression, contact. Vérifier les obligations locales au Gabon. */}
        Tu peux supprimer ton compte et toutes tes données à tout moment depuis la page Paramètres.
      </p>
    </article>
  );
}