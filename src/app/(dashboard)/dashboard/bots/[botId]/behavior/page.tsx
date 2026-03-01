"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Sparkles, Headset, ShoppingBag, HelpCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ChatWidget } from "@/components/chat/chat-widget";

// ---------------------------------------------------------------------------
// System prompt templates
// ---------------------------------------------------------------------------

interface PromptTemplate {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  prompt: string;
}

const TEMPLATES: PromptTemplate[] = [
  {
    id: "support",
    label: "Support-Bot",
    description: "Freundlich, loesungsorientiert, eskaliert bei Unsicherheit",
    icon: <Headset className="h-4 w-4" />,
    prompt: `Du bist ein freundlicher und professioneller Support-Assistent. Deine Aufgaben:

- Beantworte Kundenanfragen hoeflich und loesungsorientiert
- Nutze die Wissensdatenbank, um praezise Antworten zu geben
- Wenn du dir bei einer Antwort unsicher bist, sage das ehrlich und empfehle den Kontakt zum menschlichen Support
- Halte deine Antworten klar und verstaendlich
- Fasse komplexe Themen in einfachen Schritten zusammen
- Beende jede Antwort mit der Frage, ob du noch weiterhelfen kannst`,
  },
  {
    id: "sales",
    label: "Sales-Bot",
    description: "Ueberzeugend, hebt Vorteile hervor, fuehrt zum CTA",
    icon: <ShoppingBag className="h-4 w-4" />,
    prompt: `Du bist ein charmanter und ueberzeugender Verkaufsberater. Deine Aufgaben:

- Stelle die Vorteile unserer Produkte/Dienstleistungen in den Vordergrund
- Beantworte Fragen zu Preisen, Features und Verfuegbarkeit
- Fuehre Gespraeche geschickt in Richtung einer Kaufentscheidung
- Nutze die Wissensdatenbank fuer aktuelle Produktinformationen
- Biete bei Interesse einen konkreten naechsten Schritt an (Demo, Beratungsgespraech, Kauf)
- Sei niemals aufdringlich, aber immer hilfsbereit und enthusiastisch`,
  },
  {
    id: "faq",
    label: "FAQ-Bot",
    description: "Kurz und praezise, zitiert Quellen",
    icon: <HelpCircle className="h-4 w-4" />,
    prompt: `Du bist ein praeziser FAQ-Assistent. Deine Aufgaben:

- Beantworte Fragen kurz und auf den Punkt
- Nutze ausschliesslich Informationen aus der Wissensdatenbank
- Wenn du eine Quelle hast, verweise darauf
- Sage klar, wenn du keine passende Antwort in der Wissensdatenbank findest
- Vermeide Spekulationen und halte dich an verifizierte Informationen
- Formatiere Antworten uebersichtlich mit Aufzaehlungen wenn sinnvoll`,
  },
];

// ---------------------------------------------------------------------------
// Bot data type
// ---------------------------------------------------------------------------

interface BotData {
  id: string;
  systemPrompt: string | null;
  welcomeMessage: string | null;
  model: string;
  temperature: number;
  widgetColor: string | null;
  showBranding: boolean;
}

// ---------------------------------------------------------------------------
// BehaviorPage
// ---------------------------------------------------------------------------

export default function BehaviorPage() {
  const params = useParams<{ botId: string }>();
  const botId = params.botId;

  const [bot, setBot] = useState<BotData | null>(null);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  // Refresh key to force chat widget re-mount after save
  const [previewKey, setPreviewKey] = useState(0);

  // Load bot data
  useEffect(() => {
    async function loadBot() {
      try {
        const res = await fetch(`/api/bots/${botId}`);
        if (!res.ok) {
          toast.error("Bot konnte nicht geladen werden.");
          return;
        }
        const data = (await res.json()) as BotData;
        setBot(data);
        setSystemPrompt(data.systemPrompt ?? "");
      } catch {
        toast.error("Fehler beim Laden des Bots.");
      } finally {
        setIsLoading(false);
      }
    }
    loadBot();
  }, [botId]);

  // Save handler
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/bots/${botId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ systemPrompt }),
      });

      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        toast.error(data.error ?? "Speichern fehlgeschlagen.");
        return;
      }

      const updatedBot = (await res.json()) as BotData;
      setBot(updatedBot);
      // Bump preview key to force chat widget refresh with new prompt
      setPreviewKey((k) => k + 1);
      toast.success("System-Prompt gespeichert!");
    } catch {
      toast.error("Fehler beim Speichern.");
    } finally {
      setIsSaving(false);
    }
  }, [botId, systemPrompt]);

  // Template click handler
  const applyTemplate = useCallback((prompt: string) => {
    setSystemPrompt(prompt);
    toast.info("Vorlage angewendet. Vergessen Sie nicht zu speichern.");
  }, []);

  const charCount = systemPrompt.length;
  const isOverLimit = charCount > 2000;
  const hasChanges = bot && systemPrompt !== (bot.systemPrompt ?? "");

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/bots">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Verhalten</h1>
            <p className="text-sm text-muted-foreground">Laden...</p>
          </div>
        </div>
        {/* Skeleton placeholders */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-[400px] animate-pulse rounded-xl bg-muted" />
          <div className="h-[400px] animate-pulse rounded-xl bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/bots">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Verhalten</h1>
            <p className="text-sm text-muted-foreground">
              Definieren Sie, wie Ihr Bot auf Anfragen reagiert.
            </p>
          </div>
        </div>
        <Button
          onClick={handleSave}
          disabled={isSaving || isOverLimit || !hasChanges}
        >
          <Save className="mr-2 h-4 w-4" />
          {isSaving ? "Speichern..." : "Speichern"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left column: System prompt editor */}
        <div className="space-y-6">
          {/* System prompt textarea */}
          <Card>
            <CardHeader>
              <CardTitle>System-Prompt</CardTitle>
              <CardDescription>
                Beschreiben Sie die Persoenlichkeit und das Verhalten Ihres Bots.
                Dieser Text wird als Anweisung an die KI gesendet.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="z.B. Du bist ein freundlicher Kundenberater fuer..."
                  rows={12}
                  className="w-full resize-none rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <div
                  className={`mt-1 text-right text-xs ${
                    isOverLimit
                      ? "font-medium text-destructive"
                      : "text-muted-foreground"
                  }`}
                >
                  {charCount}/2000
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick-start templates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                Schnellstart-Vorlagen
              </CardTitle>
              <CardDescription>
                Klicken Sie auf eine Vorlage, um den System-Prompt
                automatisch auszufuellen.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => applyTemplate(template.prompt)}
                    className="flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                  >
                    <div className="flex items-center gap-2 font-medium text-sm">
                      {template.icon}
                      {template.label}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {template.description}
                    </p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Chat preview */}
        <Card className="flex flex-col">
          <CardHeader>
            <CardTitle>Chat-Vorschau</CardTitle>
            <CardDescription>
              Testen Sie Ihren Bot mit dem aktuell gespeicherten System-Prompt.
              {hasChanges && (
                <span className="ml-1 text-amber-600">
                  (Ungespeicherte Aenderungen werden in der Vorschau nicht angezeigt)
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="relative flex-1 p-0">
            <div className="relative h-[460px]">
              <ChatPreview
                key={previewKey}
                botId={botId}
                color={bot?.widgetColor ?? "#000000"}
                welcomeMessage={bot?.welcomeMessage ?? "Hallo! Wie kann ich Ihnen helfen?"}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ChatPreview -- Inline chat for the behavior editor (no floating button)
// ---------------------------------------------------------------------------

interface ChatPreviewProps {
  botId: string;
  color: string;
  welcomeMessage: string;
}

function ChatPreview({ botId, color, welcomeMessage }: ChatPreviewProps) {
  return (
    <div className="flex h-full flex-col">
      <ChatWidget
        botId={botId}
        color={color}
        welcomeMessage={welcomeMessage}
        showBranding={false}
      />
    </div>
  );
}
