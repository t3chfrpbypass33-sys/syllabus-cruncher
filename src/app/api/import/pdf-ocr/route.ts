import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const MISTRAL_OCR_URL = "https://api.mistral.ai/v1/ocr";

type OcrPage = { index?: number; markdown?: string };

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connecte-toi pour importer un document." }, { status: 401 });

  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Le service OCR n'est pas configuré." }, { status: 503 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Aucun PDF reçu." }, { status: 400 });
    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "Le PDF doit peser entre 1 octet et 15 Mo." }, { status: 413 });
    }
    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Seuls les fichiers PDF sont acceptés." }, { status: 415 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return NextResponse.json({ error: "Le fichier ne semble pas être un PDF valide." }, { status: 400 });
    }

    const response = await fetch(MISTRAL_OCR_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "mistral-ocr-latest",
        document: {
          type: "document_url",
          document_url: `data:application/pdf;base64,${bytes.toString("base64")}`,
        },
        table_format: "markdown",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(110_000),
    });

    if (!response.ok) {
      const providerStatus = response.status;
      console.error("Mistral PDF OCR request failed", { status: providerStatus });
      return NextResponse.json(
        { error: providerStatus === 429 ? "Le service OCR est temporairement occupé. Réessaie dans quelques instants." : "L'analyse OCR du PDF a échoué. Vérifie le fichier puis réessaie." },
        { status: providerStatus === 429 ? 429 : 502 },
      );
    }

    const result = await response.json() as { pages?: OcrPage[] };
    const pages = Array.isArray(result.pages) ? result.pages : [];
    const markdown = pages
      .slice()
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((page) => typeof page.markdown === "string" ? page.markdown.trim() : "")
      .filter(Boolean)
      .join("\n\n");

    if (!markdown.trim()) return NextResponse.json({ error: "Aucun texte n'a pu être reconnu dans ce PDF." }, { status: 422 });
    return NextResponse.json({ text: markdown, pageCount: pages.length });
  } catch (error) {
    console.error("PDF OCR processing failed", error instanceof Error ? { name: error.name } : { type: typeof error });
    return NextResponse.json({ error: "Impossible d'analyser ce PDF pour le moment. Réessaie." }, { status: 502 });
  }
}
