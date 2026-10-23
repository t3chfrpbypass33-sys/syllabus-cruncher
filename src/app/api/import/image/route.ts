import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { analyserImageCours, OcrResult } from "@/lib/extract/image-ocr";

// Limites acceptées
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 Mo par image
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

function romanToInt(roman: string): number | null {
  const romanMap: Record<string, number> = {
    I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
    XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18, XIX: 19, XX: 20
  };
  const clean = roman.toUpperCase().trim().replace(/[.\-:]/g, "");
  return romanMap[clean] ?? null;
}

function getOrderScore(res: OcrResult, indexFallback: number): number {
  if (res.orderIndicator.pageNumber !== null && !isNaN(res.orderIndicator.pageNumber)) {
    return res.orderIndicator.pageNumber * 1000;
  }
  const marker = res.orderIndicator.marker;
  if (marker) {
    const romVal = romanToInt(marker);
    if (romVal !== null) return romVal * 100;

    const numMatch = marker.match(/^(\d+)/);
    if (numMatch) return parseInt(numMatch[1], 10) * 100;

    const alphaMatch = marker.match(/^([a-zA-Z])/);
    if (alphaMatch) return alphaMatch[1].toUpperCase().charCodeAt(0);
  }
  return 10000 + indexFallback;
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Non autorisé. Veuillez vous connecter." },
      { status: 401 }
    );
  }

  // 1. Garde-fou : Clé API configurée
  if (!process.env.MISTRAL_API_KEY) {
    return NextResponse.json(
      { error: "Configuration manquante : la variable MISTRAL_API_KEY n'est pas définie dans .env.local." },
      { status: 500 }
    );
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll("images") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
    }

    // 2. Garde-fou : Validation du format et du poids de chaque fichier
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: `L'image "${file.name}" dépasse la limite autorisée de 10 Mo.` },
          { status: 400 }
        );
      }
      if (file.type && !ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
        return NextResponse.json(
          { error: `Le format de l'image "${file.name}" (${file.type}) n'est pas supporté. Utilisez JPG, PNG ou WEBP.` },
          { status: 400 }
        );
      }
    }

    const analyses: (OcrResult & { originalIndex: number; error?: boolean })[] = [];

    // 3. Traitement par lot avec tolérance aux pannes individuelles
    const batchSize = 2; // Réduit à 2 requêtes simultanées pour ménager le quota
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);

      const batchResults = await Promise.all(
        batch.map(async (file, batchIdx) => {
          const originalIndex = i + batchIdx;
          try {
            const buffer = Buffer.from(await file.arrayBuffer());
            const mimeType = file.type || "image/jpeg";
            const res = await analyserImageCours(buffer, mimeType);
            return { ...res, originalIndex, error: false };
          } catch (err) {
            console.error(`Erreur sur l'image index ${originalIndex} (${file.name}):`, err);
            // On ne bloque pas tout le lot : on indique que cette page spécifique a échoué
            return {
              text: `*(La photo ${file.name} n'a pas pu être analysée : image floue ou indisponible)*`,
              orderIndicator: { pageNumber: null, marker: null },
              originalIndex,
              error: true,
            };
          }
        })
      );

      analyses.push(...batchResults);

      // Petite pause de 600ms entre les lots pour respecter la fréquence de requêtes
      if (i + batchSize < files.length) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }

    // Tri automatique des photos selon les repères détectés
    analyses.sort((a, b) => {
      const scoreA = getOrderScore(a, a.originalIndex);
      const scoreB = getOrderScore(b, b.originalIndex);
      return scoreA - scoreB;
    });

    // Assemblage final du cours
    const fullText = analyses
      .map((item, idx) => {
        const rep = item.orderIndicator.pageNumber
          ? `Page ${item.orderIndicator.pageNumber}`
          : item.orderIndicator.marker
          ? `Section ${item.orderIndicator.marker}`
          : `Photo ${idx + 1}`;
        return `<!-- Début ${rep} -->\n\n${item.text}`;
      })
      .join("\n\n---\n\n");

    return NextResponse.json({ text: fullText });
  } catch (error) {
    console.error("Erreur générale lors de l'OCR Mistral :", error);
    const message = error instanceof Error ? error.message : "Erreur inattendue";
    return NextResponse.json({ error: `Échec de l'import : ${message}` }, { status: 500 });
  }
}
