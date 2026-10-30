import test from "node:test";
import assert from "node:assert/strict";
import { QuizSectionSchema } from "../src/lib/ai/types.ts";
import { hasExactCourseCitation, areWebSourcesSeparateAndSafe } from "../src/lib/ai/quiz-integrity.ts";
import { calculateQuizXp, calculateSpacedRepetition, capSectionDailyXp, isReminderDue } from "../src/lib/gamification.ts";
import { classifySection, crunch } from "../src/lib/engine/crunch.ts";

const course = "La photosynthèse convertit l’énergie lumineuse en énergie chimique. Elle se déroule dans les chloroplastes et utilise le dioxyde de carbone ainsi que l’eau pour produire du glucose et de l’oxygène.";
function question(id, quote = "Elle se déroule dans les chloroplastes") {
  return { id, difficulte: "standard", question: `Question ${id}`, options: ["A", "B", "C", "D"], reponse_correcte_index: 1, citation_exacte_cours: quote, approfondissement: { concept_cle: "photosynthèse", explication_pedagogique: "Explication liée au cours", pourquoi_piegeux: "Confondre les organites", source_cours_verifiable: "chloroplastes" } };
}
function quiz(count = 5) { return { titre_section: "Photosynthèse", questions: Array.from({ length: count }, (_, i) => question(`q${i + 1}`)) }; }

test("génération: le schéma accepte 5–10 questions et refuse les sorties hors limites", () => {
  assert.equal(QuizSectionSchema.safeParse(quiz(5)).success, true);
  assert.equal(QuizSectionSchema.safeParse(quiz(10)).success, true);
  assert.equal(QuizSectionSchema.safeParse(quiz(4)).success, false);
  assert.equal(QuizSectionSchema.safeParse(quiz(11)).success, false);
});

test("validation: chaque question doit citer textuellement le cours", () => {
  assert.equal(hasExactCourseCitation(question("q1"), course), true);
  assert.equal(hasExactCourseCitation(question("q2", "Les chloroplastes produisent du pétrole"), course), false);
});

test("validation: les sources web HTTPS restent séparées et référencées", () => {
  const sources = [{ title: "Source universitaire", url: "https://example.edu/article", snippet: "Résumé" }];
  assert.equal(areWebSourcesSeparateAndSafe(sources, "Voir [1]."), true);
  assert.equal(areWebSourcesSeparateAndSafe(sources, "Voir [2]."), false);
  assert.equal(areWebSourcesSeparateAndSafe([{ ...sources[0], url: "http://example.edu" }], "Voir [1]."), false);
});

test("reprise de quiz: XP positif ou nul, aucune pénalité après erreur, répétitions plafonnées", () => {
  const first = calculateQuizXp(Array.from({ length: 5 }, () => ({ correct: false })), false, 0);
  const repeated = calculateQuizXp(Array.from({ length: 5 }, () => ({ correct: false })), true, 3);
  assert.equal(first, 5);
  assert.equal(repeated, 5);
  assert.ok(capSectionDailyXp(30, 90) >= 0);
  assert.equal(capSectionDailyXp(30, 100), 0);
});

test("progression de révision: dates de rappel et maîtrise après succès répétés", () => {
  const submissions = [
    { percentage: 50, created_at: "2026-10-01T10:00:00Z" },
    { percentage: 90, created_at: "2026-10-02T10:00:00Z" },
    { percentage: 90, created_at: "2026-10-03T10:00:00Z" },
    { percentage: 90, created_at: "2026-10-04T10:00:00Z" },
    { percentage: 90, created_at: "2026-10-05T10:00:00Z" },
  ];
  const status = calculateSpacedRepetition(submissions, "2026-11-04");
  assert.equal(status.isMastered, true);
  assert.equal(status.intervalDays, 30);
  assert.equal(status.dueDate, "2026-11-04");
  assert.equal(isReminderDue(status.dueDate, "2026-11-04"), true);
});

test("prévisualisation: distingue le sommaire des contenus de cours et évite de lui affecter une fiche", () => {
  assert.equal(classifySection("Table des matières", "Chapitre 1 ... 2\nChapitre 2 ... 7").kind, "outline");
  const result = crunch({ rawContent: `Chapitre 1 : Photosynthèse\n${course}\n\nTable des matières\nChapitre 1 ... 1\nChapitre 2 ... 4`, sessionMinutes: 25, examDate: "2026-12-01", sessionsPerWeek: 4, today: "2026-10-29" });
  assert.ok(result.tasks.some((task) => task.kind === "summary"));
  assert.ok(result.tasks.every((task) => !/table des matières/i.test(task.title) || task.kind === "read"));
});

test("affichage et reprise: les composants gardent des messages d’erreur et un chemin explicite de reprise", async () => {
  const { readFile } = await import("node:fs/promises");
  const modal = await readFile(new URL("../src/components/course/quiz-modal.tsx", import.meta.url), "utf8");
  assert.match(modal, /Le quiz n'a pas pu être généré/);
  assert.match(modal, /saveError/);
  assert.match(modal, /Impossible d'enregistrer le score du quiz|Erreur/i);
  assert.match(modal, /restartQuiz|Recommencer|recommencer/);
  assert.match(modal, /setSaved\(true\)/);
  assert.match(modal, /setComplete\(false\)|setComplete\(true\)/);
});
