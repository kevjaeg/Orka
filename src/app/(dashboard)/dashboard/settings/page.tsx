"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Download, Shield, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeleteAccountDialog } from "@/components/dashboard/delete-account-dialog";

interface BotRetention {
  id: string;
  name: string;
  conversationRetentionDays: number;
}

const RETENTION_OPTIONS = [
  { value: 30, label: "30 Tage" },
  { value: 60, label: "60 Tage" },
  { value: 90, label: "90 Tage" },
  { value: 365, label: "365 Tage" },
] as const;

export default function SettingsPage() {
  const [bots, setBots] = useState<BotRetention[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const loadBots = useCallback(async () => {
    try {
      const res = await fetch("/api/bots");
      if (!res.ok) throw new Error("Fehler beim Laden.");
      const data = await res.json();
      setBots(
        data.bots.map(
          (b: { id: string; name: string; conversationRetentionDays: number }) => ({
            id: b.id,
            name: b.name,
            conversationRetentionDays: b.conversationRetentionDays,
          })
        )
      );
    } catch (error) {
      console.error("Failed to load bots:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBots();
  }, [loadBots]);

  async function handleExport() {
    setIsExporting(true);
    try {
      const res = await fetch("/api/gdpr/export");
      if (!res.ok) throw new Error("Fehler beim Exportieren.");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `orka-data-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Ihre Daten wurden exportiert.");
    } catch {
      toast.error("Daten konnten nicht exportiert werden.");
    } finally {
      setIsExporting(false);
    }
  }

  async function handleRetentionChange(botId: string, days: number) {
    try {
      const res = await fetch(`/api/bots/${botId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationRetentionDays: days }),
      });

      if (!res.ok) throw new Error("Fehler beim Speichern.");

      setBots((prev) =>
        prev.map((b) =>
          b.id === botId ? { ...b, conversationRetentionDays: days } : b
        )
      );

      toast.success("Aufbewahrungsfrist aktualisiert.");
    } catch {
      toast.error("Einstellung konnte nicht gespeichert werden.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Einstellungen</h1>
        <p className="mt-1 text-muted-foreground">
          Verwalten Sie Ihr Konto, Ihre Daten und Datenschutzeinstellungen.
        </p>
      </div>

      {/* Data export */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            <CardTitle>Datenexport</CardTitle>
          </div>
          <CardDescription>
            Exportieren Sie alle Ihre bei Orka gespeicherten Daten als
            JSON-Datei. Dies umfasst Ihr Profil, alle Bots, Gesprache und
            Nachrichten.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleExport} disabled={isExporting}>
            <Download className="mr-2 h-4 w-4" />
            {isExporting ? "Exportiere..." : "Meine Daten exportieren"}
          </Button>
        </CardContent>
      </Card>

      {/* Conversation retention */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <CardTitle>Aufbewahrungsfristen</CardTitle>
          </div>
          <CardDescription>
            Legen Sie fest, wie lange Chat-Gesprache gespeichert werden sollen.
            Altere Gesprache werden automatisch geloscht.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : bots.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Sie haben noch keine Bots erstellt.
            </p>
          ) : (
            <div className="space-y-4">
              {bots.map((bot) => (
                <div
                  key={bot.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <Label className="font-medium">{bot.name}</Label>
                  <select
                    value={bot.conversationRetentionDays}
                    onChange={(e) =>
                      handleRetentionChange(
                        bot.id,
                        parseInt(e.target.value, 10)
                      )
                    }
                    className="rounded-md border bg-background px-3 py-1.5 text-sm"
                  >
                    {RETENTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      {/* Danger zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <div className="flex items-center gap-2 text-destructive">
            <Shield className="h-5 w-5" />
            <CardTitle className="text-destructive">Gefahrenzone</CardTitle>
          </div>
          <CardDescription>
            Diese Aktionen sind unwiderruflich. Bitte seien Sie vorsichtig.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-destructive/30 p-4">
            <div>
              <p className="font-medium">Account loschen</p>
              <p className="text-sm text-muted-foreground">
                Loscht Ihren Account und alle zugehorigen Daten permanent.
              </p>
            </div>
            <DeleteAccountDialog />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
