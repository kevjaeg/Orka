"use client";

import { useState, useEffect } from "react";
import { User, Bot, WandSparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  sources: unknown;
  latencyMs: number | null;
  createdAt: string;
}

interface ConversationDetailProps {
  conversationId: string | null;
  botId: string;
  onCorrect: (userMessage: string, botMessage: string) => void;
}

export function ConversationDetail(props: ConversationDetailProps) {
  const { conversationId, onCorrect } = props;
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    async function loadMessages() {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/conversations/${conversationId}/messages`
        );
        if (!res.ok) throw new Error("Fehler beim Laden.");
        const data = await res.json();
        setMessages(data.messages);
      } catch (error) {
        console.error("Failed to load messages:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadMessages();
  }, [conversationId]);

  if (!conversationId) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">
          Wahlen Sie ein Gesprach aus, um die Nachrichten zu sehen.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className={cn("flex gap-3", i % 2 === 0 ? "" : "justify-end")}
          >
            <Skeleton className="h-16 w-3/4 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">Keine Nachrichten in diesem Gesprach.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <TooltipProvider delayDuration={200}>
        {messages.map((msg, index) => {
          const isUser = msg.role === "user";
          const isAssistant = msg.role === "assistant";

          // Find the previous user message for correction context
          const previousUserMessage = isAssistant
            ? messages
                .slice(0, index)
                .reverse()
                .find((m) => m.role === "user")
            : null;

          return (
            <div
              key={msg.id}
              className={cn(
                "flex gap-2",
                isUser ? "justify-end" : "justify-start"
              )}
            >
              {!isUser && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                  <Bot className="h-3.5 w-3.5" />
                </div>
              )}
              <div
                className={cn(
                  "group relative max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  isUser
                    ? "rounded-br-md bg-primary text-primary-foreground"
                    : "rounded-bl-md bg-muted"
                )}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <div
                  className={cn(
                    "mt-1 flex items-center gap-2 text-xs opacity-60",
                    isUser ? "justify-end" : "justify-start"
                  )}
                >
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString("de-DE", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {msg.latencyMs !== null && isAssistant && (
                    <span>{msg.latencyMs}ms</span>
                  )}
                </div>

                {/* Correction button for assistant messages */}
                {isAssistant && previousUserMessage && (
                  <div className="absolute -right-2 -top-2 opacity-0 transition-opacity group-hover:opacity-100">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="secondary"
                          size="icon"
                          className="h-7 w-7 rounded-full shadow-sm"
                          onClick={() =>
                            onCorrect(
                              previousUserMessage.content,
                              msg.content
                            )
                          }
                        >
                          <WandSparkles className="h-3.5 w-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Antwort korrigieren</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                )}
              </div>
              {isUser && (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs">
                  <User className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </TooltipProvider>
    </div>
  );
}
