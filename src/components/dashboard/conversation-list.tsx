"use client";

import { useState, useCallback } from "react";
import { MessageSquare, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Conversation {
  id: string;
  sessionId: string;
  messageCount: number;
  lastMessageAt: string | null;
  createdAt: string;
}

interface ConversationListProps {
  botId: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return "Unbekannt";

  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return "Gerade eben";
  if (diffMinutes < 60) return `vor ${diffMinutes} Min.`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `vor ${diffHours} Std.`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `vor ${diffDays} Tag${diffDays > 1 ? "en" : ""}`;

  return date.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function ConversationList({
  botId,
  selectedId,
  onSelect,
}: ConversationListProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoaded, setInitialLoaded] = useState(false);

  const loadConversations = useCallback(
    async (nextCursor: string | null = null) => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ botId, limit: "20" });
        if (nextCursor) params.set("cursor", nextCursor);

        const res = await fetch(`/api/conversations?${params}`);
        if (!res.ok) throw new Error("Fehler beim Laden der Gesprache.");

        const data = await res.json();
        setConversations((prev) =>
          nextCursor
            ? [...prev, ...data.conversations]
            : data.conversations
        );
        setCursor(data.nextCursor);
        setHasMore(data.hasMore);
      } catch (error) {
        console.error("Failed to load conversations:", error);
      } finally {
        setIsLoading(false);
        setInitialLoaded(true);
      }
    },
    [botId]
  );

  // Load on mount
  if (!initialLoaded && !isLoading) {
    loadConversations();
  }

  if (!initialLoaded) {
    return (
      <div className="space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <MessageSquare className="h-10 w-10 text-muted-foreground" />
        <p className="mt-3 text-sm font-medium">Noch keine Gesprache</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Gesprache erscheinen hier, sobald Besucher mit Ihrem Bot chatten.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="space-y-1 p-2">
        {conversations.map((conv) => (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={cn(
              "flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors",
              selectedId === conv.id
                ? "bg-primary/10 text-primary"
                : "hover:bg-accent"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-medium">
                {conv.sessionId.slice(0, 8)}...
              </span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <MessageSquare className="h-3 w-3" />
                {conv.messageCount}
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(conv.lastMessageAt)}
            </div>
          </button>
        ))}
      </div>

      {hasMore && (
        <div className="p-3">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => loadConversations(cursor)}
            disabled={isLoading}
          >
            {isLoading ? "Laden..." : "Mehr laden"}
          </Button>
        </div>
      )}
    </div>
  );
}
