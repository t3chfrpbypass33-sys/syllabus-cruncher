import { htmlToBlocks } from "./html-blocks";
import type { Block } from "./types";

export async function parseDocx(buffer: ArrayBuffer): Promise<{ blocks: Block[]; warnings: string[] }> {
  const mammoth = await import("mammoth");
  const result = await mammoth.convertToHtml(
    docxInput(buffer),
    {
      // Mappage des styles Word français et anglais vers les balises H1/H2/H3
      styleMap: [
        "p[style-name='Title'] => h1:fresh",
        "p[style-name='Titre'] => h1:fresh",
        "p[style-name='Subtitle'] => h2:fresh",
        "p[style-name='Titre 1'] => h1:fresh",
        "p[style-name='Titre 2'] => h2:fresh",
        "p[style-name='Titre 3'] => h3:fresh",
      ],
      convertImage: mammoth.images.imgElement(() => Promise.resolve({ src: "" })),
    },
  );
  const warnings = result.messages.filter((m) => m.type === "error").map((m) => m.message);
  return { blocks: htmlToBlocks(result.value), warnings };
}

function docxInput(buffer: ArrayBuffer): { arrayBuffer: ArrayBuffer } {
  const NodeBuffer = (globalThis as { Buffer?: { from(b: ArrayBuffer): unknown } }).Buffer;
  return NodeBuffer ? ({ arrayBuffer: buffer, buffer: NodeBuffer.from(buffer) } as never) : { arrayBuffer: buffer };
}
