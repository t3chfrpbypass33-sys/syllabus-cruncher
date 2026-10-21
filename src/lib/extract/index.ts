import { blocksToText } from "./serialize";
import { ExtractError, type ExtractedDocument } from "./types";

export * from "./types";
export { blocksToMarkdown, blocksToText } from "./serialize";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const ACCEPTED_TYPES = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function detectFormat(file: File): "pdf" | "docx" | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "pdf";
  if (name.endsWith(".docx") || file.type.includes("wordprocessingml")) return "docx";
  return null;
}

/** Importe un PDF ou DOCX côté navigateur et renvoie les blocs structurés et le texte. */
export async function extractFile(file: File): Promise<ExtractedDocument> {
  const format = detectFormat(file);
  if (!format) {
    if (file.name.toLowerCase().endsWith(".doc")) {
      throw new ExtractError("Les anciens fichiers .doc ne sont pas pris en charge : enregistre-le en .docx.");
    }
    throw new ExtractError("Format non pris en charge. Choisis un fichier PDF ou DOCX.");
  }
  if (file.size > MAX_FILE_BYTES) throw new ExtractError("Fichier trop lourd (15 Mo maximum).");

  const buffer = await file.arrayBuffer();
  let parsed;
  try {
    parsed =
      format === "pdf"
        ? await (await import("./pdf")).parsePdf(buffer)
        : await (await import("./docx")).parseDocx(buffer);
  } catch (e) {
    if (e instanceof ExtractError) throw e;
    if (e instanceof Error && /password/i.test(e.name + e.message)) {
      throw new ExtractError("Ce PDF est protégé par un mot de passe.");
    }
    throw new ExtractError("Impossible de lire ce fichier. Il est peut-être endommagé.");
  }

  const text = blocksToText(parsed.blocks);
  if (!text) throw new ExtractError("Aucun texte trouvé dans ce fichier.");
  return { fileName: file.name, format, blocks: parsed.blocks, text, warnings: parsed.warnings };
}
