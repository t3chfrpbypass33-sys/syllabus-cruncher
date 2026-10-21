import styles from "./landing.module.css";
import { IconBook, IconBolt, IconCheck, IconClock, IconPlus } from "./icons";

/* Aperçus décoratifs de l'application. Les noms de tâches suivent ceux que produit l'import. */

export function HeroDevice() {
  return (
    <div className={styles.stage} role="img" aria-label="Aperçu de l'écran d'accueil de l'application avec un exemple de cours">
      <div className={styles.deviceWrap}>
      <div className={styles.phone}>
        <div className={styles.phoneScreen}>
          <div className={styles.pTop}>
            <span className={styles.pLogo}>
              <span className={styles.pLogoMark}>
                <IconBolt size={13} />
              </span>
              Syllabus Cruncher
            </span>
            <span className={styles.pAvatar}>K</span>
          </div>

          <div className={styles.pHello}>Salut Kwame</div>
          <div className={styles.pSub}>2 sessions restantes aujourd&apos;hui</div>

          <div className={styles.pGoal}>
            <div className={styles.pGoalHead}>
              <span>Objectif du jour</span>
              <span>1 / 3</span>
            </div>
            <div className={styles.pBar}>
              <div className={styles.pBarFill} style={{ width: "33%" }} />
            </div>
          </div>

          <ul className={styles.pTasks}>
            <li className={styles.pTask}>
              <span className={`${styles.pCheck} ${styles.pCheckOn}`}>
                <IconCheck size={14} />
              </span>
              <div className={styles.pTaskBody}>
                <div className={styles.pTaskTitle} style={{ textDecoration: "line-through", opacity: 0.55 }}>
                  Lire : Le consentement
                </div>
                <div className={styles.pTaskMeta}>25 min</div>
              </div>
            </li>
            <li className={styles.pTask}>
              <span className={styles.pCheck} />
              <div className={styles.pTaskBody}>
                <div className={styles.pTaskTitle}>Lire : La capacité</div>
                <div className={styles.pTaskMeta}>25 min</div>
              </div>
              <span className={styles.pTaskBtn}>Lire</span>
            </li>
            <li className={styles.pTask}>
              <span className={styles.pCheck} />
              <div className={styles.pTaskBody}>
                <div className={styles.pTaskTitle}>Fiche : La capacité</div>
                <div className={styles.pTaskMeta}>25 min</div>
              </div>
            </li>
          </ul>

          <div className={styles.pExam}>
            <div className={styles.pExamHead}>
              <span>Droit des obligations</span>
              <span className={styles.pExamTag}>J-19</span>
            </div>
            <div className={styles.pBar} style={{ background: "rgba(255,255,255,0.7)" }}>
              <div className={styles.pBarFill} style={{ width: "17%" }} />
            </div>
          </div>

          <div className={styles.pNav}>
            <span className={`${styles.pNavItem} ${styles.pNavItemOn}`} />
            <span className={styles.pNavItem} />
            <span className={styles.pNavPlus}>
              <IconPlus size={22} />
            </span>
            <span className={styles.pNavItem} />
            <span className={styles.pNavItem} />
          </div>
        </div>
      </div>

      <div className={styles.floatCard} aria-hidden>
        <div className={styles.floatLabel}>Session de lecture</div>
        <div className={styles.floatTime}>18:42</div>
        <div className={styles.floatTitle}>La capacité</div>
      </div>
      </div>
    </div>
  );
}

export function StepPaste() {
  return (
    <div className={`${styles.stepVisual} ${styles.tintBlue}`} aria-hidden>
      <div className={styles.vPaste}>
        <div className={styles.vHead}>Chapitre 1 : Le consentement</div>
        <div className={styles.vLine} />
        <div className={`${styles.vLine} ${styles.vLineShort}`} />
        <div className={styles.vHead} style={{ marginTop: 10 }}>
          Chapitre 2 : La capacité
        </div>
        <div className={styles.vLine} />
      </div>
      <span className={styles.vBadge}>2 chapitres repérés</span>
    </div>
  );
}

export function StepPlan() {
  return (
    <div className={`${styles.stepVisual} ${styles.tintOrange}`} aria-hidden>
      <div className={styles.vRow}>
        <span>Lire : Le consentement</span>
        <span>Lun.</span>
      </div>
      <div className={styles.vRow}>
        <span>Fiche : Le consentement</span>
        <span>Mer.</span>
      </div>
      <div className={styles.vRow}>
        <span>Lire : La capacité</span>
        <span>Ven.</span>
      </div>
      <div className={styles.vRow}>
        <span>Révision active</span>
        <span>J-2</span>
      </div>
    </div>
  );
}

export function StepTrack() {
  return (
    <div className={`${styles.stepVisual} ${styles.tintGreen}`} aria-hidden>
      <div className={styles.vRow}>
        <span className={styles.vDone}>Lire : Le consentement</span>
        <span>
          <IconCheck size={15} />
        </span>
      </div>
      <div className={styles.vProgress}>
        <div className={styles.pGoalHead}>
          <span>Progression</span>
          <span>6 / 14 tâches</span>
        </div>
        <div className={styles.pBar}>
          <div className={styles.pBarFill} style={{ width: "43%", background: "var(--green)" }} />
        </div>
      </div>
    </div>
  );
}

export function ReaderMock() {
  return (
    <div className={styles.reader} role="img" aria-label="Aperçu d'une session de lecture avec minuteur et barre de progression">
      <div className={styles.readerHead}>
        <div className={styles.readerKickerRow}>
          <div>
            <div className={styles.readerSmall}>Session d&apos;étude, tâche 1 sur 2</div>
            <div className={styles.readerCourse}>Droit des obligations</div>
          </div>
        </div>
        <div className={styles.readerBar}>
          <div className={styles.readerBarFill} />
        </div>
      </div>

      <div className={styles.readerTools}>
        <div className={styles.readerSizes}>
          {[14, 16, 18, 20].map((s) => (
            <span key={s} className={`${styles.readerSize} ${s === 16 ? styles.readerSizeOn : ""}`}>
              {s}
            </span>
          ))}
        </div>
        <div className={styles.readerTimer}>
          <IconClock size={16} />
          18:42
        </div>
      </div>

      <div className={styles.readerBody}>
        <div className={styles.readerKicker}>
          <IconBook size={14} />
          Lecture
        </div>
        <h3 className={styles.readerTitle}>Le consentement</h3>
        <p className={styles.readerP}>
          Pour être valable, un contrat exige un consentement libre et éclairé de chaque partie. Les vices du
          consentement sont :
        </p>
        <ul className={styles.readerList}>
          <li>l&apos;erreur</li>
          <li>le dol</li>
          <li>la violence</li>
        </ul>
        <div className={styles.readerSub}>LE DOL</div>
        <p className={styles.readerP}>
          Le dol consiste à obtenir l&apos;accord de l&apos;autre par des manœuvres ou des mensonges.
        </p>
      </div>

      <div className={styles.readerFoot}>
        <div className={styles.readerBtn}>Terminer la session</div>
      </div>
    </div>
  );
}
