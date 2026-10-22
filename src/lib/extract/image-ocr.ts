import { mistral } from "@ai-sdk/mistral";
import { generateText } from "ai";

export interface OcrResult {
  text: string;
  orderIndicator: {
    pageNumber: number | null;
    marker: string | null; // "I", "II", "A", "1-", etc.
  };
}

export async function analyserImageCours(
  buffer: Buffer,
  mimeType: string
): Promise<OcrResult> {
  const base64Data = buffer.toString("base64");

  const prompt = `Tu es un expert en OCR universitaire, scientifique et médical.
Transcris intégralement le contenu visible sur cette image de cours sans rien inventer.

Règles impératives :
1. FORMULES SCIENTIFIQUES :
   - Transcris TOUTES les équations, formules mathématiques, grandeurs physiques et réactions chimiques en syntaxe LaTeX valide.
   - En ligne : utilise des simples dollars ou \\(...\\), exemple : $f(x) = ax^2 + bx + c$.
   - Formule isolée / centrée : utilise des doubles dollars ou \\[...\\], exemple : $$\\Delta = b^2 - 4ac$$.
   - Conserve les indices, exposants, intégrales, fractions et symboles grecs.
2. STRUCTURE DU COURS :
   - Titres : utilise les dièses (# Grand Titre, ## Titre, ### Sous-titre).
   - Listes : utilise des tirets (- élément) ou des numéros (1. élément).
   - Tableaux de mesures ou données : utilise TOUJOURS un tableau Markdown standard avec une ligne vide avant et après :
     | Grandeur | Valeur 1 | Valeur 2 |
     |---|---|---|
     | pH | 1.3 | 1.4 |
3. REPÈRES D'ORDRE :
   - Indique en tout début de réponse, sur la toute première ligne, le marqueur d'ordre détecté sous ce format exact :
     [REPÈRE: page=X, marqueur=Y]
     (où X est le numéro de page ou vide, et Y est le premier grand titre/chiffre romain/lettre comme "I", "II", "A", "1.", ou vide).
   - Commence ensuite la transcription du texte à la ligne suivante.`;

  const { text } = await generateText({
    model: mistral("pixtral-12b-2409"),
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image",
            image: `data:${mimeType};base64,${base64Data}`,
          },
        ],
      },
    ],
    temperature: 0.1,
  });

  // Extraction du repère d'ordre
  let pageNumber: number | null = null;
  let marker: string | null = null;
  let cleanText = text;

  const headerMatch = text.match(/^\[REPÈRE:\s*(?:page=(\d*))?,\s*(?:marqueur=([^\]]*))?\]\s*\n?/i);
  if (headerMatch) {
    if (headerMatch[1]) pageNumber = parseInt(headerMatch[1], 10);
    if (headerMatch[2] && headerMatch[2].trim() !== "") marker = headerMatch[2].trim();
    cleanText = text.replace(headerMatch[0], "").trim();
  }

  return {
    text: cleanText,
    orderIndicator: { pageNumber, marker },
  };
}
