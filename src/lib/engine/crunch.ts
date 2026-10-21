import { addDays, diffDays } from "@/lib/dates";
import type { Block } from "@/lib/extract/types";
import { blocksToText } from "@/lib/extract/serialize";

export type TaskKind = "read" | "summary" | "review";
export type PlannedSection = { position: number; title: string; content: string; blocks?: Block[] };
export type PlannedTask = {
  title: string;
  scheduled_date: string;
  duration_min: number;
  order_index: number;
  kind: TaskKind;
  section_index: number | null;
  part: number | null;
  parts: number | null;
};
export type CrunchWarning = "capacity" | "chunks" | "truncated" | "thin";
export type CrunchInput = {
  rawContent: string;
  sessionMinutes: number;
  examDate: string; // YYYY-MM-DD
  sessionsPerWeek: number;
  today: string; // YYYY-MM-DD
  blocks?: Block[]; // <--- Support des blocs extraits de PDF/DOCX
};
export type CrunchResult = {
  sections: PlannedSection[];
  tasks: PlannedTask[];
  unitCount: number;
  warnings: CrunchWarning[];
};

type Unit = { title: string; content: string; blocks?: Block[] };

const MAX_UNITS = 60;
const CHUNK_SIZE = 1500;
const LONG_SECTION = 4000;
const THIN = 200;

const NOISE =
  /^(bibliograph|références?|évaluation|evaluation|modalités|contact|horaires?|prérequis|pré-requis|objectifs?|présentation|plan du cours|informations?|annexes?)/i;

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
  const tests: ((l: string) => boolean)[] = [
    ...HEADING_TIERS.map((re) => (l: string) => re.test(l)),
    isUpperHeading,
  ];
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
  t = t.replace(/\s*:\s*/, " – ");
  return t.length > 90 ? `${t.slice(0, 87)}…` : t;
}

const shortTitle = (t: string) => (t.length > 40 ? `${t.slice(0, 37)}…` : t);
const tidy = (s: string) => s.replace(/\n{3,}/g, "\n\n").trim();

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
      return { title: cleanTitle(lines[idx] ?? ""), content: tidy(lines.slice(idx + 1, end).join("\n")) };
    });
    return { units: all.slice(0, MAX_UNITS), mode: "headings", truncated: all.length > MAX_UNITS };
  }

  const pieces = text
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .flatMap((p) => splitLong(p, CHUNK_SIZE));

  const chunks: string[] = [];
  let current: string[] = [];
  let len = 0;
  for (const piece of pieces) {
    current.push(piece);
    len += piece.length;
    if (len >= CHUNK_SIZE) {
      chunks.push(current.join("\n\n"));
      current = [];
      len = 0;
    }
  }
  if (current.length) {
    if (chunks.length && len < 200) chunks[chunks.length - 1] += `\n\n${current.join("\n\n")}`;
    else chunks.push(current.join("\n\n"));
  }

  const all = chunks.map((c, i) => {
    const words = c.split(/\s+/);
    const start = words.slice(0, 6).join(" ");
    return { title: `Section ${i + 1} – ${start}${words.length > 6 ? "…" : ""}`, content: c };
  });
  return { units: all.slice(0, MAX_UNITS), mode: "chunks", truncated: all.length > MAX_UNITS };
}

/** Découpage sémantique d'après les titres de niveaux 1, 2 ou 3 extraits */
export function parseBlockUnits(
  blocks: Block[],
): { units: Unit[]; mode: "headings"; truncated: boolean } | null {
  const isChapter = (b: Block, level: number) =>
    b.type === "heading" && b.level === level && !NOISE.test(b.text.replace(/^[\d.)\sIVX\-–:]+/, ""));
  for (const level of [1, 2, 3]) {
    const idx = blocks.flatMap((b, i) => (isChapter(b, level) ? [i] : []));
    if (idx.length < 2) continue;
    const all: Unit[] = idx.map((start, k) => {
      const body = blocks.slice(start + 1, idx[k + 1] ?? blocks.length);
      const head = blocks[start] as Extract<Block, { type: "heading" }>;
      return { title: cleanTitle(head.text), content: tidy(blocksToText(body)), blocks: body };
    }).filter((u) => u.blocks?.length);
    if (all.length < 2) continue;
    return { units: all.slice(0, MAX_UNITS), mode: "headings", truncated: all.length > MAX_UNITS };
  }
  return null;
}

export function crunch(input: CrunchInput): CrunchResult {
  const { rawContent, sessionMinutes: m, examDate, sessionsPerWeek: s, today } = input;
  const daysLeft = diffDays(today, examDate);
  if (daysLeft < 1) throw new Error("La date d'examen doit être au moins demain.");

  const { units, mode, truncated } = (input.blocks && parseBlockUnits(input.blocks)) || parseUnits(rawContent);
  if (units.length === 0) throw new Error("Impossible de découper ce texte. Colle un extrait plus complet.");

  const sections: PlannedSection[] = units.map((u, i) => ({
    position: i,
    title: u.title,
    content: u.content,
    ...(u.blocks ? { blocks: u.blocks } : {}),
  }));

  type Item = {
    title: string;
    duration: number;
    kind: TaskKind;
    section: number | null;
    part: number | null;
    parts: number | null;
  };
  const list: Item[] = [];

  units.forEach((u, i) => {
    if (u.content.length > LONG_SECTION) {
      list.push(
        { title: `Lire (1/2) : ${u.title}`, duration: m, kind: "read", section: i, part: 1, parts: 2 },
        { title: `Lire (2/2) : ${u.title}`, duration: m, kind: "read", section: i, part: 2, parts: 2 }
      );
    } else {
      list.push({ title: `Lire : ${u.title}`, duration: m, kind: "read", section: i, part: null, parts: null });
    }
    list.push({ title: `Fiche : ${u.title}`, duration: m, kind: "summary", section: i, part: null, parts: null });
  });

  const group = units.length <= 6 ? 1 : units.length <= 20 ? 2 : 3;
  for (let i = 0; i < units.length; i += group) {
    const names = units.slice(i, i + group).map((u) => shortTitle(u.title));
    list.push({
      title: `Révision active : ${names.join(" · ")}`,
      duration: Math.min(15, m),
      kind: "review",
      section: null,
      part: null,
      parts: null,
    });
  }

  const studyDays: string[] = [];
  for (let i = 0; i < daysLeft; i++) {
    if (Math.floor((i * s) / 7) !== Math.floor(((i - 1) * s) / 7)) studyDays.push(addDays(today, i));
  }

  const T = list.length;
  const S = studyDays.length;
  const warnings: CrunchWarning[] = [];
  if (mode === "chunks") warnings.push("chunks");
  if (truncated) warnings.push("truncated");
  if (units.filter((u) => u.content.length < THIN).length / units.length >= 0.6) warnings.push("thin");

  let dayOf: (k: number) => string;
  if (T <= S) {
    dayOf = (k) => studyDays[Math.floor((k * S) / T)] ?? today;
  } else {
    const perDay = Math.ceil(T / S);
    warnings.push("capacity");
    dayOf = (k) => studyDays[Math.min(S - 1, Math.floor(k / perDay))] ?? today;
  }

  const tasks: PlannedTask[] = list.map((t, k) => ({
    title: t.title,
    scheduled_date: dayOf(k),
    duration_min: t.duration,
    order_index: k,
    kind: t.kind,
    section_index: t.section,
    part: t.part,
    parts: t.parts,
  }));

  return { sections, tasks, unitCount: units.length, warnings };
}
