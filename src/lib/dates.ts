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