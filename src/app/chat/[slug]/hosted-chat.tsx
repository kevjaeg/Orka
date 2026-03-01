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
import { v4 as uuidv4 } from "uuid";
import { MessageCircle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatMessage } from "@/components/chat/chat-message";
import { ChatInput } from "@/components/chat/chat-input";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PublicBot {
  id: string;
  slug: string;
  name: string;
  welcomeMessage: string | null;
  color: string | null;
  position: "bottom-right" | "bottom-left";
  isActive: boolean;
}

interface HostedChatProps {
  bot: PublicBot;
  isEmbed: boolean;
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
// Inactive bot view
// ---------------------------------------------------------------------------

function InactiveBot() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <AlertTriangle className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-semibold">
          Dieser Chat ist derzeit nicht verfügbar
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Der Chat-Bot ist momentan deaktiviert. Bitte versuchen Sie es
          später erneut.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// KI Disclaimer
// ---------------------------------------------------------------------------

function KiDisclaimer({ isEmbed }: { isEmbed: boolean }) {
  return (
    <div
      className={cn(
        "border-t bg-muted/50 px-4 py-2 text-center text-xs text-muted-foreground",
        isEmbed && "text-[11px]"
      )}
    >
      Dieser Chat wird von einer KI unterstützt. Antworten können fehlerhaft
      sein.
    </div>
  );
}

// ---------------------------------------------------------------------------
// Active chat view (separated to avoid conditional hooks)
// ---------------------------------------------------------------------------

function ActiveChat({
  bot,
  isEmbed,
}: {
  bot: PublicBot;
  isEmbed: boolean;
}) {
  const [sessionId, setSessionId] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isVisible, setIsVisible] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const color = bot.color || "#6366f1";
  const welcomeMessage =
    bot.welcomeMessage || "Hallo! Wie kann ich Ihnen helfen?";

  // Initialize session ID on mount
  useEffect(() => {
    setSessionId(getSessionId());
  }, []);

  // postMessage communication for embed mode
  useEffect(() => {
    if (!isEmbed) return;

    // Notify parent that the chat is ready
    try {
      window.parent.postMessage({ type: "orka:ready" }, "*");
    } catch {
      // Silently ignore if parent is not accessible
    }

    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "orka:toggle") {
        setIsVisible((prev) => !prev);
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isEmbed]);

  // Memoize transport to avoid re-creating on every render
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { botId: bot.id, sessionId },
      }),
    [bot.id, sessionId]
  );

  const { messages, sendMessage, status, error } = useChat({
    id: `orka-hosted-${bot.id}`,
    transport,
  });

  // Scroll to bottom when new messages arrive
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

  // Shared message list rendering
  const messageList = (
    <>
      {/* Welcome message */}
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
      {isStreaming &&
        messages.length > 0 &&
        messages[messages.length - 1]?.role === "user" && (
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
    </>
  );

  // Embed mode: minimal layout -- just the chat window
  if (isEmbed) {
    if (!isVisible) return null;

    return (
      <div className="flex h-screen flex-col bg-background">
        <div className="flex-1 overflow-y-auto p-1">{messageList}</div>
        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSend}
          isDisabled={isStreaming}
          color={color}
        />
        <KiDisclaimer isEmbed />
      </div>
    );
  }

  // Standard mode: full page with header and footer
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header
        className="flex items-center gap-3 px-4 py-3 text-white shadow-sm"
        style={{ backgroundColor: color }}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
          <MessageCircle className="h-4 w-4" />
        </div>
        <div>
          <h1 className="text-sm font-semibold">{bot.name}</h1>
          <p className="text-xs text-white/70">Online</p>
        </div>
      </header>

      {/* Chat area */}
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <div className="flex-1 overflow-y-auto p-1">{messageList}</div>
        <ChatInput
          value={inputValue}
          onChange={setInputValue}
          onSubmit={handleSend}
          isDisabled={isStreaming}
          color={color}
        />
      </div>

      {/* KI Disclaimer */}
      <KiDisclaimer isEmbed={false} />

      {/* Footer */}
      <footer className="border-t px-4 py-2 text-center text-xs text-muted-foreground">
        Powered by{" "}
        <a
          href="https://orka.app"
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium hover:underline"
        >
          Orka
        </a>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// HostedChat (entry point, handles inactive vs. active split)
// ---------------------------------------------------------------------------

export function HostedChat({ bot, isEmbed }: HostedChatProps) {
  if (!bot.isActive) {
    return <InactiveBot />;
  }

  return <ActiveChat bot={bot} isEmbed={isEmbed} />;
}
