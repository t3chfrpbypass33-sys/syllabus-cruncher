export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] };

const LIST_MARK = /^(?:[-•*–—▪◦·]|\d{1,2}[.)])\s+/;

function normalize(text: string): string {
  let t = text.replace(/\r\n?/g, "\n").trim();
  // Texte copié d'un PDF : pas de ligne vide, on sépare après les fins de phrase.
  if (!/\n\s*\n/.test(t)) t = t.replace(/([.!?:;])\n(?=[A-ZÀ-Ý•\-–\d])/g, "$1\n\n");
  return t;
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function isHeadingLike(s: string): boolean {
  if (s.length > 80) return false;
  const letters = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letters.length < 4) return false;
  const upper = letters.replace(/[^A-ZÀ-Ý]/g, "").length;
  return upper / letters.length >= 0.8;
}

export function parseBlocks(content: string): Block[] {
  const blocks: Block[] = [];

  for (const raw of normalize(content).split(/\n\s*\n/)) {
    const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
    let para: string[] = [];
    let items: string[] = [];

    const flushPara = () => {
      if (!para.length) return;
      const joined = para.join(" ");
      if (para.length === 1 && isHeadingLike(joined)) blocks.push({ type: "h", text: joined });
      else blocks.push({ type: "p", text: joined });
      para = [];
    };
    const flushList = () => {
      if (!items.length) return;
      blocks.push({ type: "ul", items });
      items = [];
    };

    for (const line of lines) {
      if (LIST_MARK.test(line)) {
        flushPara();
        items.push(line.replace(LIST_MARK, ""));
      } else {
        flushList();
        para.push(line);
      }
    }
    flushPara();
    flushList();
  }
  return blocks;
}

/** Coupe un texte en deux moitiés, à la limite de paragraphe (ou de phrase) la plus proche du milieu. */
export function splitInHalves(content: string): [string, string] {
  const t = normalize(content);
  const paras = t.split(/\n\s*\n/);

  if (paras.length >= 2) {
    let acc = 0;
    let best = 1;
    let bestDiff = Infinity;
    for (let i = 0; i < paras.length - 1; i++) {
      acc += paras[i].length + 2;
      const diff = Math.abs(acc - t.length / 2);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i + 1;
      }
    }
    return [paras.slice(0, best).join("\n\n"), paras.slice(best).join("\n\n")];
  }

  const mid = Math.floor(t.length / 2);
  const candidates = [t.lastIndexOf(". ", mid), t.indexOf(". ", mid)].filter((i) => i > 0);
  const cut = candidates.length
    ? candidates.reduce((a, b) => (Math.abs(a - mid) <= Math.abs(b - mid) ? a : b)) + 1
    : t.indexOf(" ", mid);
  if (cut <= 0) return [t, ""];
  return [t.slice(0, cut).trim(), t.slice(cut).trim()];
}