import { blocksToText } from "./serialize";
import { markdownToBlocks } from "./markdown-blocks";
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
  let parsed: { blocks: import("./types").Block[]; warnings: string[] } | undefined;
  let localError: unknown;
  try {
    parsed = format === "pdf"
      ? await (await import("./pdf")).parsePdf(buffer)
      : await (await import("./docx")).parseDocx(buffer);
  } catch (e) {
    localError = e;
  }

  const text = parsed ? blocksToText(parsed.blocks) : "";
  // A PDF with no selectable text is likely a scan. Send it to server-side OCR,
  // where the Mistral key remains private, and parse its Markdown structurally.
  if (format === "pdf" && (!text || text.trim().length < 200)) {
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/import/pdf-ocr", { method: "POST", body: form });
      const result = await response.json() as { text?: string; error?: string };
      if (!response.ok || !result.text) {
        throw new ExtractError(result.error || "L'OCR du PDF n'a pas pu aboutir.");
      }
      const ocrBlocks = markdownToBlocks(result.text);
      const ocrText = blocksToText(ocrBlocks);
      if (!ocrText.trim()) throw new ExtractError("Aucun texte n'a pu être reconnu dans ce PDF.");
      return {
        fileName: file.name,
        format,
        blocks: ocrBlocks,
        text: ocrText,
        warnings: ["OCR appliqué : relis les formules et symboles scientifiques avant de créer le planning."],
      };
    } catch (error) {
      if (localError instanceof Error && /password/i.test(localError.name + localError.message)) {
        throw new ExtractError("Ce PDF est protégé par un mot de passe.");
      }
      if (error instanceof ExtractError) throw error;
      throw new ExtractError("Ce PDF semble être scanné, mais l'OCR n'a pas pu le lire. Réessaie ou importe des images des pages.");
    }
  }

  if (!parsed) {
    if (localError instanceof ExtractError) throw localError;
    if (localError instanceof Error && /password/i.test(localError.name + localError.message)) {
      throw new ExtractError("Ce PDF est protégé par un mot de passe.");
    }
    throw new ExtractError("Impossible de lire ce fichier. Il est peut-être endommagé.");
  }
  if (!text) throw new ExtractError("Aucun texte trouvé dans ce fichier.");
  return { fileName: file.name, format, blocks: parsed.blocks, text, warnings: parsed.warnings };
}
