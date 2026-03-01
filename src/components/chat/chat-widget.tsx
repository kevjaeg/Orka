"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { MessageCircle, X } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { cn } from "@/lib/utils";
import { ChatMessage } from "./chat-message";
import { ChatInput } from "./chat-input";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface ChatWidgetProps {
  /** The bot ID to chat with. */
  botId: string;
  /** Accent color for the widget (hex). */
  color?: string;
  /** Position of the floating button. */
  position?: "bottom-right" | "bottom-left";
  /** Initial welcome message displayed without API call. */
  welcomeMessage?: string;
  /** Whether to show the "Powered by Orka" badge. */
  showBranding?: boolean;
}

// ---------------------------------------------------------------------------
// Session ID helper
// ---------------------------------------------------------------------------

const SESSION_STORAGE_KEY = "orka_session_id";

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sessionId = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!sessionId) {
    sessionId = uuidv4();
    sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  }
  return sessionId;
}

// ---------------------------------------------------------------------------
// Typing indicator
// ---------------------------------------------------------------------------

function TypingIndicator({ color }: { color: string }) {
  return (
    <div className="flex gap-2 px-3 py-2">
      <div
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
        style={{ backgroundColor: color }}
      >
        AI
      </div>
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-muted px-4 py-3">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ChatWidget
// ---------------------------------------------------------------------------

export function ChatWidget({
  botId,
  color = "#000000",
  position = "bottom-right",
  welcomeMessage = "Hallo! Wie kann ich Ihnen helfen?",
  showBranding = true,
}: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState("");

  // Initialize session ID on mount (client-side only)
  useEffect(() => {
    setSessionId(getSessionId());
  }, []);

  // Memoize transport to avoid re-creating on every render
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { botId, sessionId },
      }),
    [botId, sessionId]
  );

  const {
    messages,
    sendMessage,
    status,
    error,
  } = useChat({
    id: `orka-${botId}`,
    transport,
  });

  // Scroll to bottom when new messages arrive or when streaming
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  const isStreaming = status === "streaming" || status === "submitted";

  const handleSend = useCallback(async () => {
    const text = inputValue.trim();
    if (!text || isStreaming) return;
    setInputValue("");
    await sendMessage({ text });
  }, [inputValue, isStreaming, sendMessage]);

  const toggleOpen = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const positionClasses =
    position === "bottom-left" ? "left-4 sm:left-6" : "right-4 sm:right-6";

  return (
    <>
      {/* Chat Window */}
      <div
        className={cn(
          "fixed bottom-20 z-50 flex w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl",
          "transition-all duration-300 ease-out",
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-4 scale-95 opacity-0",
          positionClasses
        )}
        style={{ height: "min(500px, calc(100vh - 8rem))" }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 text-white"
          style={{ backgroundColor: color }}
        >
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            <span className="text-sm font-medium">Chat</span>
          </div>
          <button
            onClick={toggleOpen}
            className="rounded-full p-1 transition-colors hover:bg-white/20"
            aria-label="Chat schliessen"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-1">
          {/* Welcome message (static, not from API) */}
          {welcomeMessage && (
            <div className="flex gap-2 px-3 py-2">
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: color }}
              >
                AI
              </div>
              <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-sm leading-relaxed">
                <p>{welcomeMessage}</p>
              </div>
            </div>
          )}

          {/* Chat messages */}
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} color={color} />
          ))}

          {/* Typing indicator */}
          {isStreaming && messages.length > 0 && messages[messages.length - 1]?.role === "user" && (
            <TypingIndicator color={color} />
          )}

          {/* Error display */}
          {error && (
            <div className="mx-3 my-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error.message === "limit_reached"
                ? "Nachrichtenlimit erreicht. Bitte upgraden Sie Ihren Plan."
                : "Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut."}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Branding badge */}
        {showBranding && (
          <div className="border-t px-3 py-1 text-center">
            <span className="text-[10px] text-muted-foreground">
              Powered by{" "}
              <a
                href="https://orka.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium hover:underline"
              >
                Orka
              </a>
            </span>
          </div>
        )}

        {/* Input */}
        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSend}
          isDisabled={isStreaming}
          color={color}
        />
      </div>

      {/* Floating toggle button */}
      <button
        onClick={toggleOpen}
        className={cn(
          "fixed bottom-4 z-50 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-lg transition-all duration-300 hover:scale-105 sm:bottom-6",
          positionClasses
        )}
        style={{ backgroundColor: color }}
        aria-label={isOpen ? "Chat schliessen" : "Chat oeffnen"}
      >
        <div
          className={cn(
            "absolute transition-all duration-300",
            isOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          )}
        >
          <MessageCircle className="h-6 w-6" />
        </div>
        <div
          className={cn(
            "absolute transition-all duration-300",
            isOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
          )}
        >
          <X className="h-6 w-6" />
        </div>
      </button>
    </>
  );
}
