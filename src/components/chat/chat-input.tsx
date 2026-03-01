"use client";

import {
  useRef,
  useCallback,
  type KeyboardEvent,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  /** Current input value. */
  value: string;
  /** Called when the input value changes. */
  onChange: (value: string) => void;
  /** Called when the user submits the message. */
  onSubmit: () => void;
  /** Whether the chat is currently processing. */
  isDisabled?: boolean;
  /** Accent color for the send button. */
  color?: string;
}

/**
 * Auto-resizing textarea with Enter-to-send and Shift+Enter for newlines.
 */
export function ChatInput({
  value,
  onChange,
  onSubmit,
  isDisabled = false,
  color = "#000000",
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  }, []);

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      onChange(e.target.value);
      adjustHeight();
    },
    [onChange, adjustHeight]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (value.trim() && !isDisabled) {
          onSubmit();
          // Reset height after sending
          if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
          }
        }
      }
    },
    [value, isDisabled, onSubmit]
  );

  const handleFormSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      if (value.trim() && !isDisabled) {
        onSubmit();
        if (textareaRef.current) {
          textareaRef.current.style.height = "auto";
        }
      }
    },
    [value, isDisabled, onSubmit]
  );

  return (
    <form
      onSubmit={handleFormSubmit}
      className="flex items-end gap-2 border-t bg-background px-3 py-2"
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Nachricht eingeben..."
        disabled={isDisabled}
        rows={1}
        className={cn(
          "max-h-[120px] min-h-[36px] flex-1 resize-none rounded-xl border bg-muted/50 px-3 py-2 text-sm",
          "placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring",
          "disabled:cursor-not-allowed disabled:opacity-50"
        )}
      />
      <button
        type="submit"
        disabled={!value.trim() || isDisabled}
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition-opacity",
          "disabled:opacity-40"
        )}
        style={{ backgroundColor: color }}
        aria-label="Nachricht senden"
      >
        <SendHorizontal className="h-4 w-4" />
      </button>
    </form>
  );
}
