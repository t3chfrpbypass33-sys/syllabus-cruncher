import type { Block } from "./types";

/** Convertit le Markdown d'OCR en blocs sans altérer le contenu des formules LaTeX. */
export function markdownToBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    const text = paragraph.join(" ").replace(/\s+/g, " ").trim();
    if (text) blocks.push({ type: "paragraph", text });
    paragraph = [];
  };

  const isTableLine = (line: string) => /^\s*\|.*\|\s*$/.test(line);
  const isTableSeparator = (line: string) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);

  for (let i = 0; i < lines.length;) {
    const line = lines[i].trim();
    if (!line) {
      flushParagraph();
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push({ type: "heading", level: heading[1].length as 1 | 2 | 3, text: heading[2].trim() });
      i++;
      continue;
    }

    if (isTableLine(line)) {
      flushParagraph();
      const rows: string[][] = [];
      while (i < lines.length && isTableLine(lines[i].trim())) {
        const rowLine = lines[i].trim();
        if (!isTableSeparator(rowLine)) {
          rows.push(rowLine.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim()));
        }
        i++;
      }
      if (rows.length) blocks.push({ type: "table", rows });
      continue;
    }

    const listMatch = line.match(/^\s*((?:[-*+])|(?:\d+[.)]))\s+(.+)$/);
    if (listMatch) {
      flushParagraph();
      const ordered = /^\d/.test(listMatch[1]);
      const items: string[] = [];
      while (i < lines.length) {
        const match = lines[i].match(/^\s*((?:[-*+])|(?:\d+[.)]))\s+(.+)$/);
        if (!match || /^\d/.test(match[1]) !== ordered) break;
        items.push(match[2].trim());
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    paragraph.push(line);
    i++;
  }
  flushParagraph();
  return blocks;
}
