import type { QuestionQcm, WebSource } from "./types";

export function hasExactCourseCitation(question: QuestionQcm, courseText: string): boolean {
  if (!question.citation_exacte_cours) return false;

  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, " ")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

  const normCourse = normalize(courseText);
  const normQuote = normalize(question.citation_exacte_cours);

  if (normQuote.length >= 15 && normCourse.includes(normQuote)) return true;

  const words = normQuote.split(" ").filter(Boolean);
  if (words.length >= 4) {
    const subset = words.slice(0, Math.min(words.length, 6)).join(" ");
    if (subset.length >= 15 && normCourse.includes(subset)) return true;
  }

  return false;
}

export function areWebSourcesSeparateAndSafe(sources: WebSource[], synthesis: string): boolean {
  if (!sources.length) return synthesis.trim().length === 0;
  if (sources.some((source) => {
    try { return new URL(source.url).protocol !== "https:"; } catch { return true; }
  })) return false;
  const refs = [...synthesis.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1]));
  return refs.every((index) => Number.isInteger(index) && index >= 1 && index <= sources.length);
}
