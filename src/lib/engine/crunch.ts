import { addDays, diffDays } from "@/lib/dates";

export type PlannedTask = {
  title: string;
  scheduled_date: string;
  duration_min: number;
  order_index: number;
};
export type CrunchWarning = "capacity" | "chunks" | "truncated";
export type CrunchInput = {
  rawContent: string;
  sessionMinutes: number;
  examDate: string; // YYYY-MM-DD
  sessionsPerWeek: number;
  today: string; // YYYY-MM-DD
};
export type CrunchResult = { tasks: PlannedTask[]; unitCount: number; warnings: CrunchWarning[] };

type Unit = { title: string; size: number };

const MAX_UNITS = 60;
const CHUNK_SIZE = 1500;

const NOISE =
  /^(bibliograph|références?|évaluation|evaluation|modalités|contact|horaires?|prérequis|pré-requis|objectifs?|présentation|plan du cours|informations?|annexes?)/i;

// Du plus fiable au moins fiable : on utilise le premier niveau qui trouve au moins 2 titres.
const HEADING_TIERS: RegExp[] = [
  /^(chapitre|chap\.?|partie|section|module|séance|séquence|leçon|unité|thème|semaine|cours)\s*(n°\s*)?\d+/i,
  /^[IVX]{1,5}\s*[.)\-–:]\s*\S/,
  /^\d{1,2}\s*[.)]\s+\S/,
];

function isUpperHeading(line: string): boolean {
  if (line.length < 6 || line.length > 80 || /[.;]$/.test(line)) return false;
  const letters = line.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letters.length < 5) return false;
  const upper = letters.replace(/[^A-ZÀ-Ý]/g, "").length;
  return upper / letters.length >= 0.8;
}

function findHeadings(lines: string[]): number[] {
  const tests: ((l: string) => boolean)[] = [...HEADING_TIERS.map((re) => (l: string) => re.test(l)), isUpperHeading];
  for (const test of tests) {
    const idx = lines.reduce<number[]>((acc, l, i) => {
      if (l && test(l) && !NOISE.test(l.replace(/^[\d.)\sIVX\-–:]+/, ""))) acc.push(i);
      return acc;
    }, []);
    if (idx.length >= 2) return idx;
  }
  return [];
}

function cleanTitle(line: string): string {
  let t = line.replace(/\s+/g, " ").trim().replace(/[:.\-–]+$/, "").trim();
  t = t.replace(/\s*:\s*/, " – "); // premier « : » seulement
  return t.length > 90 ? `${t.slice(0, 87)}…` : t;
}

const shortTitle = (t: string) => (t.length > 40 ? `${t.slice(0, 37)}…` : t);

function splitLong(p: string, max: number): string[] {
  const out: string[] = [];
  let rest = p;
  while (rest.length > max) {
    let cut = rest.lastIndexOf(" ", max);
    if (cut < max / 2) cut = max;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

function parseUnits(text: string): { units: Unit[]; mode: "headings" | "chunks"; truncated: boolean } {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const heads = findHeadings(lines);

  if (heads.length >= 2) {
    const all = heads.map((idx, i) => {
      const end = heads[i + 1] ?? lines.length;
      return { title: cleanTitle(lines[idx]), size: lines.slice(idx + 1, end).join(" ").length };
    });
    return { units: all.slice(0, MAX_UNITS), mode: "headings", truncated: all.length > MAX_UNITS };
  }

  // Pas de titres : découpe en sections de taille égale
  const pieces = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .flatMap((p) => splitLong(p, CHUNK_SIZE));
  const chunks: string[] = [];
  let current = "";
  for (const piece of pieces) {
    current = current ? `${current} ${piece}` : piece;
    if (current.length >= CHUNK_SIZE) {
      chunks.push(current);
      current = "";
    }
  }
  if (current) {
    if (chunks.length && current.length < 200) chunks[chunks.length - 1] += ` ${current}`;
    else chunks.push(current);
  }
  const all = chunks.map((c, i) => {
    const words = c.split(" ");
    const start = words.slice(0, 6).join(" ");
    return { title: `Section ${i + 1} – ${start}${words.length > 6 ? "…" : ""}`, size: c.length };
  });
  return { units: all.slice(0, MAX_UNITS), mode: "chunks", truncated: all.length > MAX_UNITS };
}

export function crunch(input: CrunchInput): CrunchResult {
  const { rawContent, sessionMinutes: m, examDate, sessionsPerWeek: s, today } = input;
  const daysLeft = diffDays(today, examDate);
  if (daysLeft < 1) throw new Error("La date d'examen doit être au moins demain.");

  const { units, mode, truncated } = parseUnits(rawContent);
  if (units.length === 0) throw new Error("Impossible de découper ce texte. Colle un extrait plus complet.");

  // 1. Liste ordonnée des tâches
  const list: { title: string; duration: number }[] = [];
  for (const u of units) {
    if (u.size > 4000) {
      list.push({ title: `Lire (1/2) : ${u.title}`, duration: m }, { title: `Lire (2/2) : ${u.title}`, duration: m });
    } else {
      list.push({ title: `Lire : ${u.title}`, duration: m });
    }
    list.push({ title: `Fiche : ${u.title}`, duration: m });
  }
  const group = units.length <= 6 ? 1 : units.length <= 20 ? 2 : 3;
  for (let i = 0; i < units.length; i += group) {
    const names = units.slice(i, i + group).map((u) => shortTitle(u.title));
    list.push({ title: `Révision active : ${names.join(" · ")}`, duration: Math.min(15, m) });
  }

  // 2. Jours d'étude : exactement `s` par semaine, aujourd'hui inclus, examen exclu
  const studyDays: string[] = [];
  for (let i = 0; i < daysLeft; i++) {
    if (Math.floor((i * s) / 7) !== Math.floor(((i - 1) * s) / 7)) studyDays.push(addDays(today, i));
  }

  // 3. Répartition
  const T = list.length;
  const S = studyDays.length;
  const warnings: CrunchWarning[] = [];
  if (mode === "chunks") warnings.push("chunks");
  if (truncated) warnings.push("truncated");

  let dayOf: (k: number) => string;
  if (T <= S) {
    dayOf = (k) => studyDays[Math.floor((k * S) / T)];
  } else {
    const perDay = Math.ceil(T / S);
    warnings.push("capacity");
    dayOf = (k) => studyDays[Math.min(S - 1, Math.floor(k / perDay))];
  }

  const tasks: PlannedTask[] = list.map((t, k) => ({
    title: t.title,
    scheduled_date: dayOf(k),
    duration_min: t.duration,
    order_index: k,
  }));

  return { tasks, unitCount: units.length, warnings };
}