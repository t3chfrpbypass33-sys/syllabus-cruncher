export type AnalyticsEvent =
  | { name: "sign_up"; params?: { method?: string } }
  | { name: "create_syllabus"; params?: { task_count?: number; session_duration?: number } }
  | { name: "generate_fiche"; params?: { section_id?: string; section_title?: string } }
  | { name: "generate_quiz"; params?: { section_id?: string; section_title?: string } }
  | { name: "complete_quiz"; params?: { section_id?: string; percentage?: number; xp_earned?: number } };

export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
const CONSENT_STORAGE_KEY = "sc_cookie_consent_v1";
export interface CookieConsentPreferences { necessary: true; analytics: boolean; timestamp: number }
export function getConsent(): CookieConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try { const raw = localStorage.getItem(CONSENT_STORAGE_KEY); return raw ? JSON.parse(raw) as CookieConsentPreferences : null; } catch { return null; }
}
export function saveConsent(analytics: boolean): CookieConsentPreferences {
  const preferences: CookieConsentPreferences = { necessary: true, analytics, timestamp: Date.now() };
  if (typeof window !== "undefined") {
    try { localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(preferences)); } catch { /* storage unavailable */ }
    window.dispatchEvent(new CustomEvent("sc_consent_updated", { detail: preferences }));
  }
  return preferences;
}
export function hasAnalyticsConsent(): boolean { return Boolean(getConsent()?.analytics); }
declare global { interface Window { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] } }
export function trackEvent<T extends AnalyticsEvent["name"]>(name: T, params?: Extract<AnalyticsEvent, { name: T }>["params"]): void {
  if (typeof window === "undefined" || !hasAnalyticsConsent() || !GA_MEASUREMENT_ID || typeof window.gtag !== "function") return;
  window.gtag("event", name, params || {});
}
