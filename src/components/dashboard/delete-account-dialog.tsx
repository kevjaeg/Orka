"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CONFIRMATION_TEXT = "LOESCHEN";

export function DeleteAccountDialog() {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleDelete() {
    if (confirmation !== CONFIRMATION_TEXT) {
      toast.error(`Bitte geben Sie "${CONFIRMATION_TEXT}" ein, um fortzufahren.`);
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch("/api/gdpr/delete", {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Fehler beim Loschen.");

      toast.success("Ihr Account wurde geloscht.");
      // Redirect to homepage after deletion
      window.location.href = "/";
    } catch {
      toast.error("Account konnte nicht geloscht werden.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">Account unwiderruflich loschen</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Account endgultig loschen?
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-3">
            <span className="block">
              Diese Aktion kann nicht ruckgangig gemacht werden. Alle Ihre Daten
              werden permanent geloscht:
            </span>
            <ul className="list-inside list-disc space-y-1 text-sm">
              <li>Alle Bots und deren Konfiguration</li>
              <li>Alle Wissensdatenbanken und Dokumente</li>
              <li>Alle Chat-Gesprache und Nachrichten</li>
              <li>Ihr Benutzerprofil und Einstellungen</li>
            </ul>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2 py-2">
          <Label htmlFor="delete-confirm">
            Geben Sie <span className="font-bold">{CONFIRMATION_TEXT}</span>{" "}
            ein, um fortzufahren:
          </Label>
          <Input
            id="delete-confirm"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            placeholder={CONFIRMATION_TEXT}
            disabled={isDeleting}
          />
        </div>

        <AlertDialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setOpen(false);
              setConfirmation("");
            }}
            disabled={isDeleting}
          >
            Abbrechen
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting || confirmation !== CONFIRMATION_TEXT}
          >
            {isDeleting
              ? "Wird geloscht..."
              : "Account unwiderruflich loschen"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
