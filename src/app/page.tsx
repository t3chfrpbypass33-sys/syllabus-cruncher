import type { Metadata } from "next";
import Link from "next/link";
import { IconBolt, IconCheck, IconClock, IconPlus } from "@/components/landing/icons";
import styles from "@/components/landing/landing.module.css";
import { HeroDevice, ReaderMock, StepPaste, StepPlan, StepTrack } from "@/components/landing/mocks";
import { WAITLIST_URL, whatsappLink } from "@/lib/config";
import { ICS_EXPORT_LIVE, PAYMENTS_LIVE } from "@/lib/launch";
import { formatFCFA, getPlan } from "@/lib/plans";

export const metadata: Metadata = {
  title: "Syllabus Cruncher : ton cours découpé en sessions de révision",
  description:
    "Colle le texte de ton syllabus. Syllabus Cruncher le découpe en sections et planifie lectures, fiches et révisions jusqu'à ton examen. Gratuit pour commencer.",
};

const STEPS = [
  {
    title: "Colle ton cours",
    text: "Colle le texte de ton syllabus ou de tes notes. L'application repère les chapitres et les parties.",
    Visual: StepPaste,
  },
  {
    title: "Reçois ton plan",
    text: "Choisis la date de ton examen et ton rythme, de 1 à 7 sessions par semaine. Lectures, fiches et révisions se répartissent jusqu'au jour J.",
    Visual: StepPlan,
  },
  {
    title: "Lis et coche",
    text: "Chaque lecture s'ouvre dans l'application avec un minuteur. Quand tu termines, ta progression et ta série se mettent à jour.",
    Visual: StepTrack,
  },
];

const READER_POINTS = [
  "Taille du texte réglable, de 14 à 20 pixels.",
  "Minuteur calé sur la durée de la session.",
  "Barre de progression de lecture et bouton pour terminer la session.",
];

const SOON = [
  "Fiches de révision par IA",
  "Cartes de mémorisation",
  "Quiz d'auto-évaluation",
  "Import de PDF et de photos",
  ...(ICS_EXPORT_LIVE ? [] : ["Export vers ton calendrier"]),
];

const FAQ = [
  {
    q: "Mon texte est-il envoyé à une IA ?",
    a: "Aujourd'hui, non. Le découpage suit des règles simples et ton texte reste dans ton compte. Les autres utilisateurs ne peuvent pas le voir.",
  },
  {
    q: "Quels documents puis-je importer ?",
    a: "Tu colles du texte : un syllabus, un plan de cours ou tes notes. L'import de PDF et de photos arrive plus tard. Un simple plan de cours donne des sections courtes ; colle le contenu du cours pour lire davantage.",
  },
  {
    q: "Combien ça coûte ?",
    a: `Le plan Gratuit permet 1 syllabus actif, sans limite de durée. Le plan Pro coûte ${formatFCFA(
      getPlan("pro").price
    )} FCFA par mois et ouvre 5 syllabus actifs.${
      PAYMENTS_LIVE ? "" : " Le paiement par Mobile Money et carte ouvre bientôt."
    }`,
  },
  {
    q: "Que devient mon compte si mon abonnement expire ?",
    a: "Il repasse au plan Gratuit. Tes cours et ta progression restent dans ton compte.",
  },
  {
    q: "Est-ce que ça marche sur téléphone ?",
    a: "Oui. L'application fonctionne dans le navigateur de ton téléphone, de ta tablette et de ton ordinateur. Il n'y a rien à installer.",
  },
  {
    q: "Puis-je supprimer mes données ?",
    a: "Oui. Dans Paramètres, « Supprimer mon compte » efface ton compte, tes cours et ta progression.",
  },
];

function Plan({
  name,
  forWho,
  price,
  unit,
  items,
  pro = false,
  children,
}: {
  name: string;
  forWho: string;
  price: string;
  unit: string;
  items: { label: string; soon?: boolean }[];
  pro?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className={`${styles.plan} ${pro ? styles.planPro : ""}`}>
      <h3 className={styles.planName}>{name}</h3>
      <p className={styles.planFor}>{forWho}</p>
      <p className={styles.price}>
        <span className={styles.priceNum}>{price}</span>
        <span className={styles.priceUnit}>{unit}</span>
      </p>
      <ul className={styles.planList}>
        {items.map((it) => (
          <li key={it.label} className={`${styles.planItem} ${it.soon ? styles.planItemSoon : ""}`}>
            {it.soon ? (
              <IconClock size={18} className={`${styles.planTick} ${styles.planTickSoon}`} />
            ) : (
              <IconCheck size={18} className={styles.planTick} />
            )}
            {it.label}
          </li>
        ))}
      </ul>
      {children}
    </li>
  );
}

export default function Home() {
  const pro = getPlan("pro");
  const premium = getPlan("premium");

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <Link href="/" className={styles.brand} aria-label="Syllabus Cruncher, accueil">
            <span className={styles.brandMark}>
              <IconBolt size={18} />
            </span>
            <span className={styles.brandText}>Syllabus Cruncher</span>
          </Link>
          <nav className={styles.nav} aria-label="Navigation principale">
            <Link href="/login" className={styles.navLink}>
              Connexion
            </Link>
            <Link href="/signup" className={`${styles.btn} ${styles.btnPrimary} ${styles.btnSmall}`}>
              Commencer
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Héros */}
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroGlowA} aria-hidden />
          <div className={styles.heroGlowB} aria-hidden />
          <div className={`${styles.wrap} ${styles.heroGrid}`}>
            <div>
              <h1 id="hero-title" className={styles.h1}>
                Ton syllabus, découpé en sessions de révision.
              </h1>
              <p className={styles.heroSub}>
                Colle le texte de ton cours. Syllabus Cruncher le découpe en sections et planifie chaque lecture,
                fiche et révision jusqu&apos;à la date de ton examen.
              </p>
              <div className={styles.heroActions}>
                <Link href="/signup" className={`${styles.btn} ${styles.btnPrimary}`}>
                  Créer mon plan gratuit
                </Link>
                <a href="#comment-ca-marche" className={styles.btnText}>
                  Voir comment ça marche
                </a>
              </div>
              <p className={styles.heroNote}>Gratuit, sans carte bancaire. Pensé pour les étudiants du Gabon.</p>
            </div>
            <HeroDevice />
          </div>
        </section>

        {/* Étapes */}
        <section id="comment-ca-marche" className={styles.section} aria-labelledby="how-title">
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="how-title" className={styles.h2}>
                Comment ça marche
              </h2>
              <p className={styles.lead}>Trois étapes, de ton texte collé à ta première lecture.</p>
            </div>
            <ol className={styles.steps}>
              {STEPS.map(({ title, text, Visual }, i) => (
                <li key={title} className={styles.step}>
                  <div className={styles.stepTop}>
                    <span className={styles.stepNum}>{i + 1}</span>
                    {i < STEPS.length - 1 && <span className={styles.stepLine} aria-hidden />}
                  </div>
                  <h3 className={styles.stepTitle}>{title}</h3>
                  <p className={styles.stepText}>{text}</p>
                  <Visual />
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Lecture */}
        <section className={styles.section} aria-labelledby="reader-title">
          <div className={`${styles.wrap} ${styles.readerGrid}`}>
            <div>
              <h2 id="reader-title" className={styles.h2}>
                Lis ton cours dans l&apos;application
              </h2>
              <p className={styles.lead}>
                Chaque session ouvre la section du jour, prête à lire sur téléphone, tablette ou ordinateur.
              </p>
              <ul className={styles.checkList}>
                {READER_POINTS.map((p) => (
                  <li key={p} className={styles.checkItem}>
                    <span className={styles.checkIcon}>
                      <IconCheck size={15} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <ReaderMock />
          </div>
        </section>

        {/* À venir */}
        <section className={styles.section} aria-labelledby="soon-title" style={{ paddingTop: 0 }}>
          <div className={styles.wrap}>
            <div className={styles.soon}>
              <div className={styles.soonGrid}>
                <div>
                  <h2 id="soon-title" className={styles.h2}>
                    Ce qui arrive ensuite
                  </h2>
                  <p className={styles.lead}>Ces fonctions sont en préparation. Elles ne sont pas encore disponibles.</p>
                </div>
                <div>
                  <ul className={styles.soonList}>
                    {SOON.map((s) => (
                      <li key={s} className={styles.soonChip}>
                        {s}
                        <span className={styles.soonTag}>Bientôt</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Prix */}
        <section id="prix" className={styles.section} aria-labelledby="price-title" style={{ paddingTop: 20 }}>
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="price-title" className={styles.h2}>
                Les prix
              </h2>
              <p className={styles.lead}>Tu commences gratuitement. Les prix sont en FCFA.</p>
            </div>
            <ul className={styles.plans} style={{ margin: 0, padding: 0, listStyle: "none" }}>
              <Plan
                name="Gratuit"
                forWho="Pour essayer la méthode"
                price="0"
                unit="FCFA, sans limite de durée"
                items={[
                  { label: "1 syllabus actif" },
                  { label: "Lecture et planning complets" },
                  { label: "Copie du plan en texte" },
                  { label: "Sessions de 15, 25 ou 30 minutes" },
                ]}
              >
                <Link href="/signup" className={`${styles.btn} ${styles.btnLight} ${styles.planCta}`}>
                  Créer mon compte
                </Link>
              </Plan>

              <Plan
                name="Pro"
                forWho="Pour un semestre chargé"
                price={formatFCFA(pro.price)}
                unit="FCFA par mois"
                pro
                items={[
                  { label: "5 syllabus actifs" },
                  { label: "Sessions de 45 et 60 minutes" },
                  {
                    label: ICS_EXPORT_LIVE ? "Export vers ton calendrier" : "Export vers ton calendrier (bientôt)",
                    soon: !ICS_EXPORT_LIVE,
                  },
                ]}
              >
                {!PAYMENTS_LIVE && (
                  <p className={styles.planNote}>Le paiement par Mobile Money et carte ouvre bientôt.</p>
                )}
                <Link href="/signup" className={`${styles.btn} ${styles.btnPrimary} ${styles.planCta}`}>
                  {PAYMENTS_LIVE ? "Choisir Pro" : "Commencer gratuitement"}
                </Link>
              </Plan>

              <Plan
                name="Premium"
                forWho="Pour aller plus loin"
                price={formatFCFA(premium.price)}
                unit="FCFA par mois, prix prévu"
                items={[
                  { label: "Syllabus illimités" },
                  { label: "Quiz et mode Focus (bientôt)", soon: true },
                  { label: "Statistiques détaillées (bientôt)", soon: true },
                ]}
              >
                <a
                  href={WAITLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.btn} ${styles.btnLight} ${styles.planCta}`}
                >
                  Rejoindre la liste d&apos;attente
                </a>
              </Plan>
            </ul>
          </div>
        </section>

        {/* Questions */}
        <section className={styles.section} aria-labelledby="faq-title">
          <div className={`${styles.wrap} ${styles.faqGrid}`}>
            <h2 id="faq-title" className={styles.h2}>
              Questions fréquentes
            </h2>
            <div className={styles.faqList}>
              {FAQ.map((item) => (
                <details key={item.q} className={styles.faqItem}>
                  <summary className={styles.faqSummary}>
                    {item.q}
                    <IconPlus size={22} className={styles.faqIcon} />
                  </summary>
                  <p className={styles.faqAnswer}>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Appel final */}
        <section className={styles.section} style={{ paddingTop: 0 }} aria-labelledby="cta-title">
          <div className={styles.wrap}>
            <div className={styles.cta}>
              <h2 id="cta-title" className={styles.h2}>
                Colle ton premier cours.
              </h2>
              <p className={styles.ctaText}>Ton plan est prêt dès que tu as choisi la date de ton examen.</p>
              <div className={styles.ctaActions}>
                <Link href="/signup" className={`${styles.btn} ${styles.btnPrimary}`}>
                  Créer mon plan gratuit
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.wrap} ${styles.footerInner}`}>
          <p className={styles.copy}>© {new Date().getFullYear()} Syllabus Cruncher. Fait au Gabon.</p>
          <ul className={styles.footerLinks}>
            <li>
              <Link href="/cgu">Conditions d&apos;utilisation</Link>
            </li>
            <li>
              <Link href="/confidentialite">Confidentialité</Link>
            </li>
            <li>
              <a
                href={whatsappLink("Bonjour, j'ai une question sur Syllabus Cruncher : ")}
                target="_blank"
                rel="noopener noreferrer"
              >
                Support
              </a>
            </li>
            <li>
              <Link href="/login">Connexion</Link>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
