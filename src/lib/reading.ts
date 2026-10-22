export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string; level: number }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; headers?: string[]; rows: string[][] }
  | { type: "hr" };

const LIST_MARK = /^(?:[-•*–—▪◦·]|\d{1,2}[.)])\s+/;
const ORDERED_MARK = /^\d{1,2}[.)]\s+/;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    // 1. Séparateur horizontal (---, ***)
    if (/^(\*{3,}|-{3,}|_{3,})$/.test(line)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // 2. Titre Markdown (#, ##, ###)
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "h",
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    // 3. Tableau Markdown (| Col 1 | Col 2 |)
    if (line.includes("|") && (line.startsWith("|") || line.endsWith("|"))) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      if (tableLines.length >= 2) {
        const parsedRows = tableLines.map((rowStr) => {
          let r = rowStr;
          if (r.startsWith("|")) r = r.slice(1);
          if (r.endsWith("|")) r = r.slice(0, -1);
          return r.split("|").map((c) => c.trim());
        });

        const isSep =
          parsedRows.length > 1 &&
          parsedRows[1].every((cell) => /^:?-+:?$/.test(cell.replace(/\s+/g, "")));

        if (isSep) {
          blocks.push({
            type: "table",
            headers: parsedRows[0],
            rows: parsedRows.slice(2),
          });
        } else {
          blocks.push({
            type: "table",
            rows: parsedRows,
          });
        }
        continue;
      }
    }

    // 4. Liste à puces ou numérotée
    if (LIST_MARK.test(line)) {
      const isOrdered = ORDERED_MARK.test(line);
      const items: string[] = [];
      while (i < lines.length && LIST_MARK.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(LIST_MARK, ""));
        i++;
      }
      blocks.push({
        type: isOrdered ? "ol" : "ul",
        items,
      });
      continue;
    }

    // 5. Paragraphe standard
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().match(/^#{1,6}\s+/) &&
      !/^(\*{3,}|-{3,}|_{3,})$/.test(lines[i].trim()) &&
      !(lines[i].trim().includes("|") && (lines[i].trim().startsWith("|") || lines[i].trim().endsWith("|"))) &&
      !LIST_MARK.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    if (paraLines.length > 0) {
      const text = paraLines.join(" ");
      blocks.push({ type: "p", text });
    }
  }

  return blocks;
}

/** Coupe un texte en deux moitiés */
export function splitInHalves(content: string): [string, string] {
  const paras = content.replace(/\r\n?/g, "\n").trim().split(/\n\s*\n/);

  if (paras.length >= 2) {
    let acc = 0;
    let best = 1;
    let bestDiff = Infinity;
    for (let i = 0; i < paras.length - 1; i++) {
      acc += paras[i].length + 2;
      const diff = Math.abs(acc - content.length / 2);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i + 1;
      }
    }
    return [paras.slice(0, best).join("\n\n"), paras.slice(best).join("\n\n")];
  }

  const mid = Math.floor(content.length / 2);
  const candidates = [content.lastIndexOf(". ", mid), content.indexOf(". ", mid)].filter((i) => i > 0);
  const cut = candidates.length
    ? candidates.reduce((a, b) => (Math.abs(a - mid) <= Math.abs(b - mid) ? a : b)) + 1
    : content.indexOf(" ", mid);
  if (cut <= 0) return [content, ""];
  return [content.slice(0, cut).trim(), content.slice(cut).trim()];
}
