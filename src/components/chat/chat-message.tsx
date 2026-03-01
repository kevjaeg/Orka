"use client";

import { memo } from "react";
import Markdown from "react-markdown";
import { cn } from "@/lib/utils";
import type { UIMessage } from "ai";

interface ChatMessageProps {
  /** The UI message to render. */
  message: UIMessage;
  /** The accent color for the bot avatar. */
  color?: string;
}

/**
 * Renders a single chat message with role-appropriate styling.
 * Bot messages support markdown rendering via react-markdown.
 */
export const ChatMessage = memo(function ChatMessage({
  message,
  color = "#000000",
}: ChatMessageProps) {
  const isUser = message.role === "user";

  // Extract text content from parts
  const textContent = message.parts
    .filter((part): part is Extract<typeof part, { type: "text" }> => part.type === "text")
    .map((part) => part.text)
    .join("");

  if (!textContent) return null;

  return (
    <div
      className={cn(
        "flex gap-2 px-3 py-2",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {/* Bot avatar */}
      {!isUser && (
        <div
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
          style={{ backgroundColor: color }}
        >
          AI
        </div>
      )}

      {/* Message bubble */}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-muted text-foreground rounded-bl-md"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{textContent}</p>
        ) : (
          <Markdown
            components={{
              // Style markdown elements
              p: ({ children }) => (
                <p className="mb-2 last:mb-0">{children}</p>
              ),
              ul: ({ children }) => (
                <ul className="mb-2 ml-4 list-disc last:mb-0">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="mb-2 ml-4 list-decimal last:mb-0">{children}</ol>
              ),
              li: ({ children }) => (
                <li className="mb-0.5">{children}</li>
              ),
              strong: ({ children }) => (
                <strong className="font-semibold">{children}</strong>
              ),
              a: ({ href, children }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:opacity-80"
                >
                  {children}
                </a>
              ),
              code: ({ children }) => (
                <code className="rounded bg-black/10 px-1 py-0.5 text-xs dark:bg-white/10">
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre className="my-2 overflow-x-auto rounded bg-black/10 p-2 text-xs dark:bg-white/10">
                  {children}
                </pre>
              ),
            }}
          >
            {textContent}
          </Markdown>
        )}
      </div>
    </div>
  );
});
