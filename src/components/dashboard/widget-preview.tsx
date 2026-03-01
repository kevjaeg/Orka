"use client";

import { MessageCircle, X, Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface WidgetPreviewProps {
  color: string;
  position: "bottom-right" | "bottom-left";
  welcomeMessage: string;
}

export function WidgetPreview({
  color,
  position,
  welcomeMessage,
}: WidgetPreviewProps) {
  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-lg border bg-muted/30">
      {/* Simulated website background */}
      <div className="space-y-3 p-6">
        <div className="h-3 w-3/4 rounded bg-muted" />
        <div className="h-3 w-1/2 rounded bg-muted" />
        <div className="h-3 w-5/6 rounded bg-muted" />
        <div className="mt-6 h-3 w-2/3 rounded bg-muted" />
        <div className="h-3 w-3/4 rounded bg-muted" />
      </div>

      {/* Chat window preview */}
      <div
        className={cn(
          "absolute bottom-16 w-[280px] overflow-hidden rounded-2xl border bg-background shadow-2xl",
          position === "bottom-left" ? "left-4" : "right-4"
        )}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-2.5 text-white"
          style={{ backgroundColor: color }}
        >
          <div className="flex items-center gap-2">
            <MessageCircle className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">Chat</span>
          </div>
          <div className="rounded-full p-0.5">
            <X className="h-3 w-3" />
          </div>
        </div>

        {/* Messages area */}
        <div className="space-y-2 p-3">
          {/* Welcome message */}
          <div className="flex gap-2">
            <div
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: color }}
            >
              AI
            </div>
            <div className="max-w-[80%] rounded-xl rounded-bl-md bg-muted px-3 py-1.5 text-xs">
              {welcomeMessage || "Hallo! Wie kann ich helfen?"}
            </div>
          </div>

          {/* Sample user message */}
          <div className="flex justify-end">
            <div
              className="max-w-[80%] rounded-xl rounded-br-md px-3 py-1.5 text-xs text-white"
              style={{ backgroundColor: color }}
            >
              Hallo, ich habe eine Frage.
            </div>
          </div>

          {/* Sample bot response */}
          <div className="flex gap-2">
            <div
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: color }}
            >
              AI
            </div>
            <div className="max-w-[80%] rounded-xl rounded-bl-md bg-muted px-3 py-1.5 text-xs">
              Naturlich! Wie kann ich Ihnen helfen?
            </div>
          </div>
        </div>

        {/* Input area */}
        <div className="border-t px-3 py-2">
          <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5">
            <span className="flex-1 text-xs text-muted-foreground">
              Nachricht eingeben...
            </span>
            <Send className="h-3 w-3 text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* Floating button */}
      <button
        className={cn(
          "absolute bottom-3 flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg",
          position === "bottom-left" ? "left-4" : "right-4"
        )}
        style={{ backgroundColor: color }}
      >
        <MessageCircle className="h-5 w-5" />
      </button>
    </div>
  );
}
