"use client";
import { useState, useRef } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { FileText, Loader2, AlertCircle } from "lucide-react";

// Configurer le worker PDF.js (obligatoire)
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

type PdfExtractorProps = {
  onTextExtracted: (text: string, fileName: string) => void;
  disabled?: boolean;
};

export function PdfExtractor({ onTextExtracted, disabled }: PdfExtractorProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setLoading(true);
    setFileName(file.name);

    // Validations
    if (file.type !== "application/pdf") {
      setError("Ce fichier n'est pas un PDF valide.");
      setLoading(false);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("Le PDF est trop volumineux (10 MB maximum).");
      setLoading(false);
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      
      let fullText = "";
      const totalPages = pdf.numPages;

      for (let i = 1; i <= totalPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item) => ("str" in (item as { str?: string }) ? (item as { str: string }).str : ""))
          .join(" ")
          .replace(/\s+/g, " ");
        fullText += pageText + "\n\n";
      }

      const cleanedText = fullText
        .replace(/\s{3,}/g, "\n\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

      if (cleanedText.length < 200) {
        setError(
          "Le texte extrait est trop court. Ce PDF est probablement scanné (image) et non textuel. Copie-colle le contenu manuellement."
        );
        setLoading(false);
        return;
      }

      onTextExtracted(cleanedText, file.name.replace(/\.pdf$/i, ""));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      if (message.includes("password")) {
        setError("Ce PDF est protégé par un mot de passe.");
      } else if (message.includes("Invalid PDF")) {
        setError("Ce fichier n'est pas un PDF valide ou est corrompu.");
      } else {
        setError(`Impossible de lire ce PDF : ${message}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        className="hidden"
        disabled={disabled || loading}
      />
      
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || loading}
        className="flex items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-outline-variant/40 bg-surface-container-lowest p-6 text-sm font-semibold text-on-surface-variant transition-all hover:border-primary hover:bg-primary/5 disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="text-primary">Extraction en cours…</span>
          </>
        ) : (
          <>
            <FileText className="h-5 w-5" />
            <span>
              {fileName ? "Changer de PDF" : "Sélectionner un PDF"}
            </span>
          </>
        )}
      </button>

      {fileName && !loading && (
        <p className="text-xs text-on-surface-variant">
          Fichier : <span className="font-semibold">{fileName}</span>
        </p>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-error-container p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <p className="text-xs text-on-surface-variant">
        PDF textuels uniquement (max 10 MB). Les PDF scannés ne sont pas encore supportés.
      </p>
    </div>
  );
}