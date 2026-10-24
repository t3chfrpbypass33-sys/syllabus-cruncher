import type { QuestionQcm, WebSource } from "./types";

export function hasExactCourseCitation(question: QuestionQcm, courseText: string): boolean {
  const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
  const quote = normalize(question.citation_exacte_cours);
  return quote.length >= 18 && normalize(courseText).includes(quote);
}

export function areWebSourcesSeparateAndSafe(sources: WebSource[], synthesis: string): boolean {
  if (!sources.length) return synthesis.trim().length === 0;
  if (sources.some((source) => {
    try { return new URL(source.url).protocol !== "https:"; } catch { return true; }
  })) return false;
  const refs = [...synthesis.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1]));
  return refs.every((index) => Number.isInteger(index) && index >= 1 && index <= sources.length);
}
