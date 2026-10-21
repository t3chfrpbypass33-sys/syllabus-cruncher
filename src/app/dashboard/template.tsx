import styles from "./page-transition.module.css";

export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return <div className={styles.page}>{children}</div>;
}
