"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { FileText, Upload,  Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SyllabusDropzoneProps {
  courseId: string;
  userId: string;
  onUploadSuccess: (extractedText: string) => void;
}

export function SyllabusDropzone({ courseId, userId, onUploadSuccess }: SyllabusDropzoneProps) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "completed" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const supabase = createClient();
  const workerUrl = process.env.NEXT_PUBLIC_DOCLING_WORKER_URL || "http://127.0.0.1:8000";

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setStatus("idle");
      setErrorMsg(null);
      setProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
    },
    maxFiles: 1,
    maxSize: 15 * 1024 * 1024, // 15 Mo
  });

  const handleUpload = async () => {
    if (!file) return;
    setStatus("uploading");
    setProgress(10);

    try {
      // 1. Upload vers Supabase Storage
      const fileExt = file.name.split(".").pop();
      const filePath = `${userId}/${courseId}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("syllabus-uploads")
        .upload(filePath, file);

      if (uploadError) throw new Error("Échec de l'upload: " + uploadError.message);
      setProgress(30);

      // 2. Récupérer l'URL publique
      const { data: { publicUrl } } = supabase.storage
        .from("syllabus-uploads")
        .getPublicUrl(filePath);

      // 3. Mettre à jour la DB (statut initial)
      const { error: dbError } = await supabase
        .from("syllabi")
        .update({
          file_path: filePath,
          status: "queued"
        })
        .eq("id", courseId);

      if (dbError) throw new Error("Erreur base de données: " + dbError.message);
      setProgress(50);

      // 4. Déclencher le worker Python Docling
      const response = await fetch(`${workerUrl}/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file_url: publicUrl, course_id: courseId })
      });

      if (!response.ok) throw new Error("Le serveur de traitement n'a pas répondu.");
      setProgress(70);

      setStatus("processing");

      // 5. Écouter le temps réel Supabase pour savoir quand c'est fini
      const channel = supabase
        .channel(`syllabus-status-${courseId}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "syllabi", filter: `id=eq.${courseId}` },
          (payload) => {
            const newStatus = payload.new.status;
            if (newStatus === "completed") {
              setProgress(100);
              setStatus("completed");
              onUploadSuccess(payload.new.raw_text || "");
              channel.unsubscribe();
            } else if (newStatus === "failed") {
              setStatus("error");
              setErrorMsg("L'extraction a échoué. Le fichier est peut-être protégé ou illisible.");
              channel.unsubscribe();
            }
          }
        )
        .subscribe();

    } catch (err: unknown) {
      console.error(err);
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Une erreur inattendue est survenue.");
    }
  };

  return (
    <div className="w-full space-y-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200
          ${isDragActive ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"}
          ${status === "completed" ? "border-green-500 bg-green-500/5" : ""}
          ${status === "error" ? "border-red-500 bg-red-500/5" : ""}
        `}
      >
        <input {...getInputProps()} disabled={status === "uploading" || status === "processing"} />

        {status === "completed" ? (
          <div className="flex flex-col items-center gap-2 text-green-600">
            <CheckCircle2 className="h-10 w-10" />
            <p className="text-sm font-medium">Syllabus extrait avec succès !</p>
          </div>
        ) : file ? (
          <div className="flex flex-col items-center gap-2">
            <FileText className="h-10 w-10 text-primary" />
            <p className="text-sm font-medium truncate max-w-xs">{file.name}</p>
            <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} Mo</p>
            {status === "idle" && (
              <button
                type="button"
                className="text-xs text-red-500 hover:underline mt-2"
                onClick={(e) => { e.stopPropagation(); setFile(null); }}
              >
                Retirer le fichier
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <Upload className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">
                {isDragActive ? "Déposez le fichier ici..." : "Glissez-déposez votre syllabus"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">PDF, PNG ou JPG (Max 15 Mo)</p>
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="text-sm text-red-500 text-center bg-red-500/10 p-3 rounded-lg flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          {errorMsg}
        </p>
      )}

      {file && status === "idle" && (
        <button
          onClick={handleUpload}
          className="w-full py-2.5 px-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
        >
          Lancer l&apos;extraction
        </button>
      )}

      {(status === "uploading" || status === "processing") && (
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {status === "uploading" ? "Envoi du fichier..." : "Analyse et extraction en cours..."}
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}