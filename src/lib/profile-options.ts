export const FILIERES = ["Droit", "Éco-Gestion", "Médecine", "Prépa", "Autre"] as const;

export const LEVELS = [
  { value: "L1", label: "Licence 1", hint: "Première année" },
  { value: "L2", label: "Licence 2", hint: "Deuxième année" },
  { value: "L3", label: "Licence 3", hint: "Troisième année" },
  { value: "Master", label: "Master", hint: "M1 ou M2" },
  { value: "Grande école", label: "Grande école", hint: "Prépa, ingénieur, commerce…" },
  { value: "Autre", label: "Autre", hint: "Un autre parcours" },
] as const;