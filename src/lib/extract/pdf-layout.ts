import type { Block } from "./types";

export type TextItem = { str: string; x: number; y: number; w: number; size: number; bold: boolean };

type Line = { y: number; size: number; bold: boolean; cells: { x: number; end: number; text: string }[] };

const BULLET = /^\s*([•●▪◦■□➢➤►\-–*·o])\s+/;
const ORDERED = /^\s*(\d{1,2}|[a-z])[.)]\s+/;

/** Regroupe les glyphes en lignes et sépare les colonnes par écartement horizontal. */
export function itemsToLines(items: TextItem[]): Line[] {
  const sorted = items.filter((i) => i.str.trim()).sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: { y: number; items: TextItem[] }[] = [];
  for (const it of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - it.y) <= Math.max(2, it.size * 0.4)) last.items.push(it);
    else lines.push({ y: it.y, items: [it] });
  }
  return lines.map((l) => {
    const its = l.items.sort((a, b) => a.x - b.x);
    const cells: Line["cells"] = [];
    for (const it of its) {
      const c = cells[cells.length - 1];
      const gap = c ? it.x - c.end : Infinity;
      if (c && gap < it.size * 1.8) {
        c.text += (gap > it.size * 0.15 && !c.text.endsWith(" ") ? " " : "") + it.str;
        c.end = it.x + it.w;
      } else cells.push({ x: it.x, end: it.x + it.w, text: it.str });
    }
    // Rejoint une puce isolée avec le texte qui la suit
    for (let k = 0; k < cells.length - 1; k++) {
      const c = cells[k]!;
      if (/^\s*([•●▪◦■□➢➤►\-–*·]|\d{1,2}[.)])\s*$/.test(c.text)) {
        const next = cells[k + 1]!;
        cells.splice(k, 2, { x: c.x, end: next.end, text: `${c.text.trim()} ${next.text}` });
      }
    }
    const size = Math.max(...its.map((i) => i.size));
    const bold = its.every((i) => i.bold);
    return { y: l.y, size, bold, cells: cells.map((c) => ({ ...c, text: c.text.replace(/\s+/g, " ").trim() })) };
  });
}

/** Calcule la taille de police dominante = taille du corps de texte. */
export function bodySize(lines: Line[]): number {
  const count = new Map<number, number>();
  for (const l of lines) {
    const k = Math.round(l.size * 2) / 2;
    count.set(k, (count.get(k) ?? 0) + l.cells.reduce((n, c) => n + c.text.length, 0));
  }
  let best = 10, max = 0;
  for (const [k, n] of count) if (n > max) [best, max] = [k, n];
  return best;
}

export function linesToBlocks(lines: Line[], body: number): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let prevY: number | null = null;
  const flush = () => {
    if (para.length) blocks.push({ type: "paragraph", text: para.join(" ") });
    para = [];
  };
  const lastList = () => {
    const b = blocks[blocks.length - 1];
    return b?.type === "list" ? b : null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const text = line.cells.map((c) => c.text).join(" ");
    const gapBreak = prevY !== null && line.y - prevY > body * 1.9;
    prevY = line.y;

    // Tableaux : 2 lignes consécutives ou plus comportant au moins 2 cellules
    if (line.cells.length >= 2) {
      const run: Line[] = [line];
      while (i + 1 < lines.length && lines[i + 1]!.cells.length >= 2) run.push(lines[++i]!);
      if (run.length >= 2) {
        flush();
        blocks.push({ type: "table", rows: run.map((l) => l.cells.map((c) => c.text)) });
        prevY = run[run.length - 1]!.y;
        continue;
      }
    }

    const bullet = text.match(BULLET);
    const ratio = line.size / body;
    const short = text.length <= 100 && !/[.;,]$/.test(text);

    // Titres repérés par taille ou graisse
    if (!bullet && short && (ratio >= 1.15 || (line.bold && text.length >= 3))) {
      flush();
      const level: 1 | 2 | 3 = ratio >= 1.6 ? 1 : ratio >= 1.15 ? 2 : 3;
      blocks.push({ type: "heading", level, text });
      continue;
    }

    const ordered = text.match(ORDERED);
    if (bullet || ordered) {
      flush();
      const isOrdered = !bullet;
      const item = text.replace(bullet ? BULLET : ORDERED, "");
      const lst = lastList();
      if (lst && lst.ordered === isOrdered && !gapBreak) lst.items.push(item);
      else blocks.push({ type: "list", ordered: isOrdered, items: [item] });
      continue;
    }

    const lst = lastList();
    if (lst && !para.length && !gapBreak) {
      lst.items[lst.items.length - 1] += ` ${text}`;
      continue;
    }

    if (gapBreak) flush();
    const prev = para[para.length - 1];
    if (prev !== undefined && prev.endsWith("-")) para[para.length - 1] = prev.slice(0, -1) + text;
    else para.push(text);
  }
  flush();
  return blocks;
}
