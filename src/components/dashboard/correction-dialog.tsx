"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface CorrectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  botId: string;
  question: string;
  originalAnswer: string;
}

export function CorrectionDialog({
  open,
  onOpenChange,
  botId,
  question,
  originalAnswer,
}: CorrectionDialogProps) {
  const [answer, setAnswer] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit() {
    const trimmedAnswer = answer.trim();
    if (!trimmedAnswer) {
      toast.error("Bitte geben Sie eine korrigierte Antwort ein.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/knowledge/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botId,
          question: question.trim(),
          answer: trimmedAnswer,
        }),
      });

      if (!res.ok) {
        throw new Error("Fehler beim Speichern.");
      }

      toast.success("FAQ wurde hinzugefugt.");
      onOpenChange(false);
      setAnswer("");
    } catch {
      toast.error("FAQ konnte nicht gespeichert werden.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Antwort korrigieren</DialogTitle>
          <DialogDescription>
            Erstellen Sie einen FAQ-Eintrag mit der korrekten Antwort. Der Bot
            wird diese Antwort in Zukunft verwenden.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Frage (aus dem Gesprach)</Label>
            <div className="rounded-md bg-muted px-3 py-2 text-sm">
              {question}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">
              Ursprungliche Bot-Antwort
            </Label>
            <div className="max-h-24 overflow-y-auto rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
              {originalAnswer}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="correct-answer">Korrekte Antwort</Label>
            <Textarea
              id="correct-answer"
              placeholder="Geben Sie die korrekte Antwort ein..."
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={4}
              disabled={isLoading}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Abbrechen
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !answer.trim()}
          >
            {isLoading ? "Speichere..." : "Als FAQ speichern"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
