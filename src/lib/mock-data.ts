import type { PlanId } from "./plans";

export type Task = {
  id: string;
  title: string;
  minutes: number;
  when: string;
  urgent?: boolean;
};

export const user = { firstName: "Kwame" };

export const plan = { id: "free" as PlanId, name: "Gratuit", used: 1, max: 1, proMax: 5, proPrice: "2 500" };

export const dailyGoal = { sessions: 3, minutes: 45, done: 1 };

export const exam = {
  title: "Partiel Droit des Affaires",
  place: "Amphi Senghor",
  coefficient: 4,
  daysLeft: 4,
  timeLeft: "96h 24m",
  readiness: 68,
  remainingTasks: 12,
};

export const syllabus = {
  id: "syl_1",
  title: "Droit Constitutionnel",
  pages: 48,
  tasksDone: 24,
  tasksTotal: 32,
  next: { title: "Lecture synthèse Ch. 3", minutes: 20 },
};

export const todayTasks: Task[] = [
  {
    id: "t1",
    title: "Quiz flash : Vocabulaire juridique",
    minutes: 10,
    when: "Aujourd'hui 17:00",
    urgent: true,
  },
  {
    id: "t2",
    title: "Fiche résumé : Cas arrêt Marbury",
    minutes: 15,
    when: "Demain",
  },
];

export const stats = { progress: 72, streakDays: 6, weekTime: "3h15" };

export type PlanSession = {
  id: string;
  dayOffset: number; // -2 = avant-hier, 0 = aujourd'hui, 3 = dans 3 jours
  start: string; // "HH:MM"
  minutes: number;
  title: string;
  course: string;
  detail: string;
  kind: "reading" | "summary" | "active";
  done: boolean;
};

export const planningCourses = ["Droit Constitutionnel", "Droit des Affaires"];

export const planningSessions: PlanSession[] = [
  { id: "p1", dayOffset: -2, start: "18:00", minutes: 25, title: "Fiche : Les sources du droit", course: "Droit Constitutionnel", detail: "Chapitre 1", kind: "summary", done: true },
  { id: "p2", dayOffset: -2, start: "19:00", minutes: 20, title: "Lecture : Le pouvoir constituant", course: "Droit Constitutionnel", detail: "Chapitre 1", kind: "reading", done: true },
  { id: "p3", dayOffset: -1, start: "08:30", minutes: 20, title: "Relecture introductive : Droit des sociétés", course: "Droit des Affaires", detail: "Chapitre 1", kind: "reading", done: true },
  { id: "p4", dayOffset: -1, start: "19:00", minutes: 25, title: "Fiche : Séparation des pouvoirs", course: "Droit Constitutionnel", detail: "Chapitre 2", kind: "summary", done: true },
  { id: "p5", dayOffset: 0, start: "08:30", minutes: 20, title: "Relecture introductive : Théorie des contrats", course: "Droit des Affaires", detail: "Chapitre 2", kind: "reading", done: true },
  { id: "p6", dayOffset: 0, start: "14:15", minutes: 25, title: "Fiche synthèse : Le Conseil constitutionnel", course: "Droit Constitutionnel", detail: "Chapitre 3", kind: "summary", done: false },
  { id: "p7", dayOffset: 0, start: "19:00", minutes: 15, title: "Relecture active des fiches de la semaine", course: "Droit des Affaires", detail: "Révision", kind: "active", done: false },
  { id: "p8", dayOffset: 1, start: "08:30", minutes: 25, title: "Lecture : Le pouvoir exécutif", course: "Droit Constitutionnel", detail: "Chapitre 4", kind: "reading", done: false },
  { id: "p9", dayOffset: 1, start: "18:30", minutes: 25, title: "Fiche : Les sûretés personnelles", course: "Droit des Affaires", detail: "Chapitre 3", kind: "summary", done: false },
  { id: "p10", dayOffset: 2, start: "14:00", minutes: 20, title: "Lecture : Le contrôle de constitutionnalité", course: "Droit Constitutionnel", detail: "Chapitre 5", kind: "reading", done: false },
  { id: "p11", dayOffset: 2, start: "19:00", minutes: 25, title: "Fiche : Les sociétés commerciales", course: "Droit des Affaires", detail: "Chapitre 4", kind: "summary", done: false },
  { id: "p12", dayOffset: 3, start: "09:00", minutes: 30, title: "Révision générale : Droit constitutionnel", course: "Droit Constitutionnel", detail: "Révision", kind: "active", done: false },
];