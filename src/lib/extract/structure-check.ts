import type { Block } from "./types";

export type StructureIssue = {
  code: "no_headings" | "lost_list" | "lost_table" | "heading_only" | "merged_heading";
  message: string;
};

export type StructureStats = { headings: number; lists: number; listItems: number; tables: number; paragraphs: number };

export function structureStats(blocks: Block[]): StructureStats {
  const s: StructureStats = { headings: 0, lists: 0, listItems: 0, tables: 0, paragraphs: 0 };
  for (const b of blocks) {
    if (b.type === "heading") s.headings++;
    else if (b.type === "list") { s.lists++; s.listItems += b.items.length; }
    else if (b.type === "table") s.tables++;
    else s.paragraphs++;
  }
  return s;
}

const INLINE_BULLET = /(^|\s)[•●▪◦■➢➤►]\s+\S/g;
const CHAPTER_IN_TEXT = /\b(chapitre|partie|séance|semaine|module)\s*\d+\s*[:.\-–]/gi;

/** Heuristiques détectant d'éventuelles pertes de structure après import. */
export function checkStructure(blocks: Block[]): StructureIssue[] {
  const issues: StructureIssue[] = [];
  const stats = structureStats(blocks);
  const paras = blocks.filter((b): b is Extract<Block, { type: "paragraph" }> => b.type === "paragraph");

  if (stats.headings === 0 && paras.length > 3) {
    issues.push({ code: "no_headings", message: "Aucun titre détecté : les chapitres seront devinés à partir du texte." });
  }

  const bulletParas = paras.filter((p) => (p.text.match(INLINE_BULLET) ?? []).length >= 2).length;
  if (bulletParas > 0) {
    issues.push({ code: "lost_list", message: `${bulletParas} paragraphe(s) contiennent des puces fusionnées : une liste a peut-être été perdue.` });
  }

  const tableLike = paras.filter((p) => /\t|\S\s{4,}\S|(\|.*){2,}/.test(p.text)).length;
  if (tableLike > 0) {
    issues.push({ code: "lost_table", message: `${tableLike} paragraphe(s) ressemblent à des lignes de tableau mises à plat.` });
  }

  const merged = paras.filter((p) => (p.text.match(CHAPTER_IN_TEXT) ?? []).length >= 1 && p.text.length > 120).length;
  if (merged > 0) {
    issues.push({ code: "merged_heading", message: `${merged} titre(s) de chapitre semblent collés à du texte.` });
  }

  if (stats.headings >= 3 && stats.paragraphs + stats.lists + stats.tables === 0) {
    issues.push({ code: "heading_only", message: "Le document ne contient que des titres : la lecture sera courte." });
  }

  return issues;
}
