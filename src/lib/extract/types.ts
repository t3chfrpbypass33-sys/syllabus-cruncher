// Représentation structurée d'un document importé
export type Block =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "table"; rows: string[][] };

export type ExtractedDocument = {
  fileName: string;
  format: "pdf" | "docx";
  blocks: Block[];
  /** Texte brut avec titres sur leur propre ligne pour le cruncher */
  text: string;
  warnings: string[];
};

export class ExtractError extends Error {}
