"use client";

import { useCallback, useRef, useState } from "react";
import { FileUp, X } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

interface PdfUploaderProps {
  botId: string;
  onSuccess: () => void;
}

export function PdfUploader({ botId, onSuccess }: PdfUploaderProps) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(
    async (file: File) => {
      setError(null);

      if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
        setError("Nur PDF-Dateien sind erlaubt.");
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError(
          `Die Datei ist zu groß (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximal 10 MB.`
        );
        return;
      }

      setFileName(file.name);
      setUploading(true);
      setProgress(0);

      const formData = new FormData();
      formData.append("botId", botId);
      formData.append("file", file);

      try {
        // Use XMLHttpRequest for upload progress tracking
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();

          xhr.upload.addEventListener("progress", (e) => {
            if (e.lengthComputable) {
              setProgress(Math.round((e.loaded / e.total) * 100));
            }
          });

          xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              try {
                const data = JSON.parse(xhr.responseText);
                reject(new Error(data.error || `Fehler: ${xhr.status}`));
              } catch {
                reject(new Error(`Fehler: ${xhr.status}`));
              }
            }
          });

          xhr.addEventListener("error", () => {
            reject(new Error("Netzwerkfehler beim Upload."));
          });

          xhr.open("POST", "/api/knowledge/upload");
          xhr.send(formData);
        });

        setProgress(100);
        onSuccess();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Upload fehlgeschlagen."
        );
      } finally {
        setUploading(false);
        setFileName(null);
        setProgress(0);
        if (inputRef.current) inputRef.current.value = "";
      }
    },
    [botId, onSuccess]
  );

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 transition-colors",
          dragOver
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50",
          uploading && "pointer-events-none opacity-60"
        )}
      >
        <FileUp className="h-8 w-8 text-muted-foreground" />
        <div className="text-center">
          <p className="text-sm font-medium">
            PDF hierher ziehen oder klicken
          </p>
          <p className="text-xs text-muted-foreground">Maximal 10 MB</p>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {uploading && fileName && (
        <div className="space-y-2 rounded-lg border p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="truncate font-medium">{fileName}</span>
            <span className="text-muted-foreground">{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 text-sm text-destructive">
          <X className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
