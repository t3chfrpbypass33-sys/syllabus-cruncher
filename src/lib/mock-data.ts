export type Task = {
  id: string;
  title: string;
  minutes: number;
  when: string;
  urgent?: boolean;
};

export const user = { firstName: "Kwame" };

export const plan = { id: "free" as const, name: "Gratuit", used: 1, max: 1, proMax: 5, proPrice: "2 500" };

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