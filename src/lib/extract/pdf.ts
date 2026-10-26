import { bodySize, itemsToLines, linesToBlocks, type TextItem } from "./pdf-layout";
import { ExtractError, type Block } from "./types";

type PdfTextItem = { str: string; transform: number[]; width: number; fontName: string };
type PdfJs = typeof import("pdfjs-dist");

export async function parsePdf(buffer: ArrayBuffer): Promise<{ blocks: Block[]; warnings: string[] }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.mjs";
  return parsePdfWith(pdfjs, buffer);
}

export async function parsePdfWith(pdfjs: PdfJs, buffer: ArrayBuffer): Promise<{ blocks: Block[]; warnings: string[] }> {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages: ReturnType<typeof itemsToLines>[] = [];
  const heights: number[] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const { height } = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const styles = content.styles as Record<string, { fontFamily?: string }>;
    const items: TextItem[] = (content.items as PdfTextItem[])
      .filter((i) => typeof i.str === "string")
      .map((i) => {
        const [a = 1, b = 0, , , x = 0, y = 0] = i.transform;
        const family = `${i.fontName} ${styles[i.fontName]?.fontFamily ?? ""}`;
        return {
          str: i.str,
          x,
          y: height - y,
          w: i.width,
          size: Math.hypot(a, b),
          bold: /bold|black|heavy|semibold/i.test(family),
        };
      });
    pages.push(itemsToLines(items));
    heights.push(height);
    page.cleanup();
  }

  const all = pages.flat();
  const pagesWithoutText = pages.filter((page) => page.length === 0).length;
  if (!all.length || pagesWithoutText > 0) {
    throw new ExtractError("Ce PDF contient des pages scannées sans texte sélectionnable.");
  }

  // Détection des en-têtes / pieds de page répétitifs (présents sur >= 60% des pages)
  const freq = new Map<string, number>();
  pages.forEach((lines) => {
    new Set(lines.map((l) => l.cells.map((c) => c.text).join(" ").replace(/\d+/g, "#"))).forEach((k) =>
      freq.set(k, (freq.get(k) ?? 0) + 1),
    );
  });
  const repeated = (k: string) => pages.length >= 3 && (freq.get(k) ?? 0) >= pages.length * 0.6;

  const body = bodySize(all);
  const blocks = pages.flatMap((lines, p) =>
    linesToBlocks(
      lines.filter((l) => {
        const h = heights[p] ?? 842;
        // Seules les zones à 10% des bords peuvent être considérées comme en-tête / pied de page
        if (l.y > h * 0.1 && l.y < h * 0.9) return true;
        const t = l.cells.map((c) => c.text).join(" ");
        return !repeated(t.replace(/\d+/g, "#")) && !/^\s*(page\s*)?\d+(\s*\/\s*\d+)?\s*$/i.test(t);
      }),
      body,
    ),
  );
  return { blocks, warnings: [] };
}
