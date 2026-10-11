const TZ = "Africa/Libreville";
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Date du jour au Gabon, "YYYY-MM-DD". */
export function todayInLibreville(): string {
  return dayFormatter.format(new Date());
}

/** Horodatage (ISO) converti en date gabonaise "YYYY-MM-DD". */
export function toLibrevilleDate(timestamp: string): string {
  return dayFormatter.format(new Date(timestamp));
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${min} min`;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

const WEEKDAY_INITIALS = ["D", "L", "M", "M", "J", "V", "S"];

/** "2026-10-12" -> "L" */
export function weekdayInitial(iso: string): string {
  return WEEKDAY_INITIALS[new Date(`${iso}T00:00:00Z`).getUTCDay()];
}

const shortFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const longFormat = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const formatShortDate = (iso: string) => shortFormat.format(new Date(`${iso}T00:00:00Z`));

export function formatLongDate(iso: string): string {
  const s = longFormat.format(new Date(`${iso}T00:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}