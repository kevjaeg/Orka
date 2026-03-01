"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2, Globe, FileText, MessageSquare, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface KnowledgeSource {
  id: string;
  botId: string;
  type: "url" | "pdf" | "faq";
  name: string;
  url: string | null;
  fileKey: string | null;
  status: "pending" | "processing" | "completed" | "failed";
  errorMessage: string | null;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
}

const typeIcons = {
  url: Globe,
  pdf: FileText,
  faq: MessageSquare,
} as const;

function StatusBadge({ status }: { status: KnowledgeSource["status"] }) {
  switch (status) {
    case "pending":
      return (
        <Badge variant="outline" className="gap-1">
          <Loader2 className="h-3 w-3 animate-spin" />
          Wartend
        </Badge>
      );
    case "processing":
      return (
        <Badge variant="secondary" className="gap-1">
          <Loader2 className="h-3 w-3 animate-spin" />
          Verarbeitung...
        </Badge>
      );
    case "completed":
      return <Badge variant="default">Abgeschlossen</Badge>;
    case "failed":
      return <Badge variant="destructive">Fehlgeschlagen</Badge>;
  }
}

interface SourceListProps {
  botId: string;
  /** Incremented externally to trigger a refresh after adding a source. */
  refreshKey?: number;
}

export function SourceList({ botId, refreshKey }: SourceListProps) {
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeSource | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchSources = useCallback(async () => {
    try {
      const res = await fetch(`/api/knowledge/sources?botId=${botId}`);
      if (!res.ok) return;
      const data = await res.json();
      setSources(data.sources ?? []);
    } catch {
      // Silently fail on polling errors
    } finally {
      setLoading(false);
    }
  }, [botId]);

  // Initial fetch + refetch when refreshKey changes
  useEffect(() => {
    setLoading(true);
    fetchSources();
  }, [fetchSources, refreshKey]);

  // Poll every 2s when any source is pending/processing
  useEffect(() => {
    const hasPending = sources.some(
      (s) => s.status === "pending" || s.status === "processing"
    );

    if (hasPending) {
      pollingRef.current = setInterval(fetchSources, 2000);
    } else if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, [sources, fetchSources]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const endpoint =
        deleteTarget.type === "faq"
          ? "/api/knowledge/faq"
          : "/api/knowledge/sources";

      const res = await fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          botId,
          sourceId: deleteTarget.id,
        }),
      });

      if (res.ok) {
        setSources((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      }
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (sources.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">
          Noch keine Wissensquellen hinzugefügt. Fügen Sie eine URL, ein PDF
          oder eine FAQ hinzu.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">Typ</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="w-32">Status</TableHead>
              <TableHead className="w-20 text-right">Chunks</TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources.map((source) => {
              const Icon = typeIcons[source.type];
              return (
                <TableRow key={source.id}>
                  <TableCell>
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium truncate max-w-xs">
                        {source.name}
                      </span>
                      {source.status === "failed" && source.errorMessage && (
                        <span className="text-xs text-destructive">
                          {source.errorMessage}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={source.status} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {source.chunkCount}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(source)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Quelle löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              &bdquo;{deleteTarget?.name}&ldquo; und alle zugehörigen Chunks werden
              unwiderruflich gelöscht. Diese Aktion kann nicht rückgängig
              gemacht werden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : null}
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
