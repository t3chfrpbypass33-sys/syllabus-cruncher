import test from "node:test";
import assert from "node:assert/strict";
import { QuizSectionSchema } from "../src/lib/ai/types.ts";
import { areWebSourcesSeparateAndSafe, hasExactCourseCitation } from "../src/lib/ai/quiz-integrity.ts";
import { calculateAnswerXp, calculateQuizXp, calculateXpLevel } from "../src/lib/gamification.ts";

const course = "Le catabolisme correspond à la dégradation des molécules organiques complexes en molécules simples, libérant ainsi de l'énergie sous forme d'ATP. La glycolyse se déroule dans le cytoplasme sans utilisation directe d'oxygène.";
const question = (index) => ({
  id: `q${index}`, difficulte: "standard", question: `Question ${index}`, options: ["A", "B", "C", "D"], reponse_correcte_index: 1,
  citation_exacte_cours: "La glycolyse se déroule dans le cytoplasme sans utilisation directe d'oxygène",
  approfondissement: { concept_cle: "Glycolyse", explication_pedagogique: "Explication", pourquoi_piegeux: "Piège", source_cours_verifiable: "Phrase du cours" },
});
const quiz = { titre_section: "Métabolisme", questions: [1,2,3,4,5].map(question) };

test("le schéma n'accepte que 5 à 10 questions", () => {
  assert.equal(QuizSectionSchema.safeParse(quiz).success, true);
  assert.equal(QuizSectionSchema.safeParse({ ...quiz, questions: quiz.questions.slice(0, 4) }).success, false);
  assert.equal(QuizSectionSchema.safeParse({ ...quiz, questions: [...quiz.questions, ...[6,7,8,9,10,11].map(question)] }).success, false);
});

test("chaque citation doit être exacte dans le texte du cours", () => {
  assert.ok(quiz.questions.every((q) => hasExactCourseCitation(q, course)));
  assert.equal(hasExactCourseCitation({ ...question(6), citation_exacte_cours: "Le noyau fabrique des étoiles." }, course), false);
});

test("sources web sont séparées, HTTPS et références limitées aux sources connues", () => {
  const sources = [{ title: "Source A", url: "https://example.org/a", snippet: "extrait" }];
  assert.equal(areWebSourcesSeparateAndSafe(sources, "Complément externe [1]."), true);
  assert.equal(areWebSourcesSeparateAndSafe(sources, "Complément [2]."), false);
  assert.equal(areWebSourcesSeparateAndSafe([{ ...sources[0], url: "http://example.org/a" }], "Complément [1]."), false);
  assert.equal(areWebSourcesSeparateAndSafe([], "Une affirmation web non sourcée"), false);
});

test("XP tient compte du score, de la difficulté et des révisions sans pénalité", () => {
  const answers = [
    { correct: true, difficulty: "facile" },
    { correct: true, difficulty: "standard" },
    { correct: true, difficulty: "difficile" },
    { correct: false, difficulty: "difficile" },
    { correct: false, difficulty: "standard" },
  ];
  assert.equal(calculateAnswerXp(false, "difficile"), 0);
  assert.equal(calculateQuizXp(answers, false), 36);
  assert.equal(calculateQuizXp(answers, true), 40);
  assert.ok(calculateQuizXp(answers, true) >= calculateQuizXp(answers, false));
  assert.equal(calculateQuizXp(Array(5).fill({ correct: false }), false), 5);
});

test("progression de niveau suit des seuils progressifs", () => {
  assert.deepEqual(calculateXpLevel(150), { level: 2, currentLevelXp: 50, nextLevelThreshold: 200, percentage: 25 });
});
