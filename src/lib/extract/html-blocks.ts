import type { Block } from "./types";

const txt = (el: Element) => (el.textContent ?? "").replace(/\s+/g, " ").trim();

/** Convertit le HTML sémantique (produit par mammoth) en blocs structurés. */
export function htmlToBlocks(html: string): Block[] {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const blocks: Block[] = [];

  const walkList = (list: Element, depth = 0): string[] => {
    const items: string[] = [];
    for (const li of Array.from(list.children)) {
      if (li.tagName !== "LI") continue;
      const clone = li.cloneNode(true) as Element;
      clone.querySelectorAll("ul,ol").forEach((n) => n.remove());
      const t = txt(clone);
      if (t) items.push(`${"  ".repeat(depth)}${t}`);
      li.querySelectorAll(":scope > ul, :scope > ol").forEach((sub) => items.push(...walkList(sub, depth + 1)));
    }
    return items;
  };

  for (const el of Array.from(doc.body.children)) {
    const tag = el.tagName;
    if (/^H[1-6]$/.test(tag)) {
      const t = txt(el);
      if (t) blocks.push({ type: "heading", level: Math.min(3, Number(tag[1])) as 1 | 2 | 3, text: t });
    } else if (tag === "UL" || tag === "OL") {
      const items = walkList(el);
      if (items.length) blocks.push({ type: "list", ordered: tag === "OL", items });
    } else if (tag === "TABLE") {
      const rows = Array.from(el.querySelectorAll("tr"))
        .map((tr) => Array.from(tr.querySelectorAll("th,td")).map(txt))
        .filter((r) => r.some(Boolean));
      if (rows.length) blocks.push({ type: "table", rows });
    } else {
      const t = txt(el);
      if (!t) continue;
      // Détection des paragraphes entièrement en gras sans style de titre
      const boldText = Array.from(el.querySelectorAll("strong,b")).map(txt).join(" ").replace(/\s+/g, " ").trim();
      if (tag === "P" && boldText === t && t.length <= 100 && !/[.;,]$/.test(t)) {
        blocks.push({ type: "heading", level: 2, text: t });
      } else {
        blocks.push({ type: "paragraph", text: t });
      }
    }
  }
  return blocks;
}
