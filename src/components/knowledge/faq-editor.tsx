"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, MessageSquare, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Faq {
  id: string;
  chunkId: string;
  question: string;
  answer: string;
  createdAt: string;
}

interface FaqEditorProps {
  botId: string;
  onSourceChange: () => void;
}

export function FaqEditor({ botId, onSourceChange }: FaqEditorProps) {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Faq | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchFaqs = useCallback(async () => {
    try {
      const res = await fetch(`/api/knowledge/faq?botId=${botId}`);
      if (!res.ok) return;
      const data = await res.json();
      setFaqs(data.faqs ?? []);
    } catch {
      // Silently fail
    } finally {
      setLoading(false);
    }
  }, [botId]);

  useEffect(() => {
    fetchFaqs();
  }, [fetchFaqs]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!question.trim() || !answer.trim()) return;

    setSubmitting(true);

    try {
      const res = await fetch("/api/knowledge/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botId,
          question: question.trim(),
          answer: answer.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? `Fehler: ${res.status}`);
        return;
      }

      const data = await res.json();

      // Optimistic UI: add the new FAQ to the list immediately
      setFaqs((prev) => [
        {
          id: data.sourceId,
          chunkId: data.chunkId,
          question: data.question,
          answer: data.answer,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);

      setQuestion("");
      setAnswer("");
      setDialogOpen(false);
      onSourceChange();
    } catch {
      setError("Netzwerkfehler. Bitte versuchen Sie es erneut.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const res = await fetch("/api/knowledge/faq", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botId, sourceId: deleteTarget.id }),
      });

      if (res.ok) {
        setFaqs((prev) => prev.filter((f) => f.id !== deleteTarget.id));
        onSourceChange();
      }
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Plus className="h-4 w-4" />
              FAQ hinzufügen
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Neue FAQ hinzufügen</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="faq-question">Frage</Label>
                <Input
                  id="faq-question"
                  placeholder="z.B. Was sind Ihre Öffnungszeiten?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="faq-answer">Antwort</Label>
                <Textarea
                  id="faq-answer"
                  placeholder="z.B. Wir sind Mo-Fr von 9-17 Uhr erreichbar."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={submitting}
                  rows={4}
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button
                type="submit"
                disabled={submitting || !question.trim() || !answer.trim()}
                className="w-full"
              >
                {submitting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Hinzufügen
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {faqs.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">
              Noch keine FAQs vorhanden. Fügen Sie Frage-Antwort-Paare hinzu,
              damit Ihr Bot häufig gestellte Fragen beantworten kann.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="group flex items-start gap-3 rounded-lg border p-4"
              >
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{faq.question}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {faq.answer}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                  onClick={() => setDeleteTarget(faq)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>FAQ löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Die FAQ &bdquo;{deleteTarget?.question}&ldquo; wird unwiderruflich gelöscht.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
