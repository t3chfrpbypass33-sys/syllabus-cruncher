/**
 * Propose un nom de cours à partir de la première ligne d'un syllabus collé.
 * "SYLLABUS : DROIT DES OBLIGATIONS (L2)" -> "Droit des obligations (L2)"
 */
const PREFIX = /^(syllabus|plan de cours|programme)\s*[:\-–—]\s*/i;

function isAllCaps(s: string): boolean {
  const letters = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letters.length < 5) return false;
  const upper = letters.replace(/[^A-ZÀ-Ý]/g, "").length;
  return upper / letters.length > 0.8;
}

function softenCaps(s: string): string {
  return s
    .split(" ")
    .map((w, i) => {
      if (/\d/.test(w) || /^\(?[IVX]{1,4}\)?$/.test(w)) return w;
      const lower = w.toLowerCase();
      return i === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
    })
    .join(" ");
}

export function guessTitle(text: string): string {
  const first = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length >= 3);
  if (!first) return "";

  let t = first.replace(/^[#*\s]+/, "");
  for (let i = 0; i < 2; i++) t = t.replace(PREFIX, "");
  t = t.replace(/\s+/g, " ").trim().replace(/[:.\-–—]+$/, "").trim();
  if (!t) return "";

  if (isAllCaps(t)) t = softenCaps(t);
  return t.length > 80 ? `${t.slice(0, 79)}…` : t;
}
