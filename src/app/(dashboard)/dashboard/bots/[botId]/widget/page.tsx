"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WidgetPreview } from "@/components/dashboard/widget-preview";
import { EmbedCode } from "@/components/dashboard/embed-code";

interface BotData {
  id: string;
  slug: string;
  widgetColor: string | null;
  widgetPosition: "bottom-right" | "bottom-left";
  welcomeMessage: string | null;
}

export default function WidgetPage() {
  const params = useParams<{ botId: string }>();
  const botId = params.botId;

  const [bot, setBot] = useState<BotData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Local form state
  const [color, setColor] = useState("#000000");
  const [position, setPosition] = useState<"bottom-right" | "bottom-left">(
    "bottom-right"
  );
  const [welcomeMessage, setWelcomeMessage] = useState("");

  const loadBot = useCallback(async () => {
    try {
      const res = await fetch(`/api/bots/${botId}`);
      if (!res.ok) throw new Error("Fehler beim Laden.");
      const data: BotData = await res.json();
      setBot(data);
      setColor(data.widgetColor || "#000000");
      setPosition(data.widgetPosition);
      setWelcomeMessage(data.welcomeMessage || "");
    } catch (error) {
      console.error("Failed to load bot:", error);
      toast.error("Bot konnte nicht geladen werden.");
    } finally {
      setIsLoading(false);
    }
  }, [botId]);

  useEffect(() => {
    loadBot();
  }, [loadBot]);

  async function handleSave() {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/bots/${botId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          widgetColor: color,
          widgetPosition: position,
          welcomeMessage,
        }),
      });

      if (!res.ok) throw new Error("Fehler beim Speichern.");
      toast.success("Widget-Einstellungen gespeichert.");
    } catch {
      toast.error("Einstellungen konnten nicht gespeichert werden.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Widget</h1>
          <p className="mt-1 text-muted-foreground">
            Konfigurieren und teilen Sie Ihr Chat-Widget.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-lg" />
          <Skeleton className="h-[500px] rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Widget</h1>
          <p className="mt-1 text-muted-foreground">
            Konfigurieren und teilen Sie Ihr Chat-Widget.
          </p>
        </div>
        <Button onClick={handleSave} disabled={isSaving}>
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? "Speichere..." : "Speichern"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Settings */}
        <div className="space-y-6">
          {/* Color picker */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Farbe</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-10 w-14 cursor-pointer rounded border"
                />
                <div className="space-y-1">
                  <Label htmlFor="hex-color" className="sr-only">
                    Hex-Farbwert
                  </Label>
                  <Input
                    id="hex-color"
                    value={color}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                        setColor(val);
                      }
                    }}
                    placeholder="#000000"
                    className="w-28 font-mono text-sm"
                    maxLength={7}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Position */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Position</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                <label
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 transition-colors ${
                    position === "bottom-right"
                      ? "border-primary bg-primary/5"
                      : "hover:bg-accent"
                  }`}
                >
                  <input
                    type="radio"
                    name="position"
                    value="bottom-right"
                    checked={position === "bottom-right"}
                    onChange={() => setPosition("bottom-right")}
                    className="sr-only"
                  />
                  <span className="text-sm">Unten rechts</span>
                </label>
                <label
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 transition-colors ${
                    position === "bottom-left"
                      ? "border-primary bg-primary/5"
                      : "hover:bg-accent"
                  }`}
                >
                  <input
                    type="radio"
                    name="position"
                    value="bottom-left"
                    checked={position === "bottom-left"}
                    onChange={() => setPosition("bottom-left")}
                    className="sr-only"
                  />
                  <span className="text-sm">Unten links</span>
                </label>
              </div>
            </CardContent>
          </Card>

          {/* Welcome message */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Willkommensnachricht
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                placeholder="Hallo! Wie kann ich helfen?"
                rows={3}
                maxLength={500}
              />
              <p className="mt-1 text-xs text-muted-foreground">
                {welcomeMessage.length} / 500 Zeichen
              </p>
            </CardContent>
          </Card>

          {/* Embed code */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Einbettung & Teilen
              </CardTitle>
            </CardHeader>
            <CardContent>
              {bot && (
                <EmbedCode
                  botSlug={bot.slug}
                  color={color}
                  position={position}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live preview */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Live-Vorschau</Label>
          <WidgetPreview
            color={color}
            position={position}
            welcomeMessage={welcomeMessage}
          />
        </div>
      </div>
    </div>
  );
}
