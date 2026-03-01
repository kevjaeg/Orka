"use client";

import { Copy, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface EmbedCodeProps {
  botSlug: string;
  color: string;
  position: "bottom-right" | "bottom-left";
}

export function EmbedCode({ botSlug, color, position }: EmbedCodeProps) {
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const scriptCode = `<script src="https://orka.app/widget.js" data-bot-id="${botSlug}" data-color="${color}" data-position="${position}"></script>`;
  const hostedLink = `https://orka.app/chat/${botSlug}`;

  async function copyToClipboard(text: string, type: "script" | "link") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "script") {
        setCopiedScript(true);
        setTimeout(() => setCopiedScript(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
      toast.success("Kopiert!");
    } catch {
      toast.error("Kopieren fehlgeschlagen.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Script embed code */}
      <div className="space-y-2">
        <Label>Einbettungscode</Label>
        <p className="text-xs text-muted-foreground">
          Fugen Sie diesen Code vor dem schliessenden{" "}
          <code className="rounded bg-muted px-1">&lt;/body&gt;</code>-Tag
          Ihrer Website ein.
        </p>
        <div className="relative">
          <pre className="overflow-x-auto rounded-lg border bg-muted/50 p-3 text-xs">
            <code>{scriptCode}</code>
          </pre>
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-2 h-7 w-7"
            onClick={() => copyToClipboard(scriptCode, "script")}
          >
            {copiedScript ? (
              <Check className="h-3.5 w-3.5 text-green-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>

      {/* Hosted link */}
      <div className="space-y-2">
        <Label>Gehosteter Link</Label>
        <p className="text-xs text-muted-foreground">
          Teilen Sie diesen Link direkt, um den Chat in einem eigenen Fenster zu
          offnen.
        </p>
        <div className="relative">
          <div className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2.5">
            <code className="flex-1 text-xs">{hostedLink}</code>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              onClick={() => copyToClipboard(hostedLink, "link")}
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-green-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
