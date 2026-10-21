import type { Block } from "./types";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/** Rendu texte brut pour l'algorithme de révision. */
export function blocksToText(blocks: Block[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "heading") out.push(clean(b.text));
    else if (b.type === "paragraph") out.push(clean(b.text));
    else if (b.type === "list")
      out.push(b.items.map((it, i) => `${b.ordered ? `${i + 1})` : "-"} ${clean(it)}`).join("\n"));
    else out.push(b.rows.map((r) => r.map(clean).join(" | ")).join("\n"));
  }
  return out.filter(Boolean).join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Rendu Markdown pour la prévisualisation. */
export function blocksToMarkdown(blocks: Block[]): string {
  const out: string[] = [];
  for (const b of blocks) {
    if (b.type === "heading") out.push(`${"#".repeat(b.level)} ${clean(b.text)}`);
    else if (b.type === "paragraph") out.push(clean(b.text));
    else if (b.type === "list")
      out.push(b.items.map((it, i) => `${b.ordered ? `${i + 1}.` : "-"} ${clean(it)}`).join("\n"));
    else if (b.rows.length) {
      const w = Math.max(...b.rows.map((r) => r.length));
      const pad = (r: string[]) => [...r, ...Array(w - r.length).fill("")];
      const line = (r: string[]) => `| ${pad(r).map((c) => clean(c).replace(/\|/g, "\\|")).join(" | ")} |`;
      out.push([line(b.rows[0] ?? []), `|${" --- |".repeat(w)}`, ...b.rows.slice(1).map(line)].join("\n"));
    }
  }
  return out.join("\n\n");
}
