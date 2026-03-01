"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Separator } from "@/components/ui/separator";
import { ConversationList } from "@/components/dashboard/conversation-list";
import { ConversationDetail } from "@/components/dashboard/conversation-detail";
import { CorrectionDialog } from "@/components/dashboard/correction-dialog";

export default function ConversationsPage() {
  const params = useParams<{ botId: string }>();
  const botId = params.botId;

  const [selectedConversation, setSelectedConversation] = useState<
    string | null
  >(null);

  // Correction dialog state
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionQuestion, setCorrectionQuestion] = useState("");
  const [correctionOriginalAnswer, setCorrectionOriginalAnswer] = useState("");

  function handleCorrect(userMessage: string, botMessage: string) {
    setCorrectionQuestion(userMessage);
    setCorrectionOriginalAnswer(botMessage);
    setCorrectionOpen(true);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Gesprache</h1>
        <p className="mt-1 text-muted-foreground">
          Sehen Sie alle Chat-Gesprache mit Ihrem Bot ein und korrigieren Sie
          Antworten.
        </p>
      </div>

      <div className="flex h-[calc(100vh-14rem)] overflow-hidden rounded-lg border">
        {/* Conversation list sidebar */}
        <div className="w-72 shrink-0 overflow-y-auto border-r">
          <ConversationList
            botId={botId}
            selectedId={selectedConversation}
            onSelect={setSelectedConversation}
          />
        </div>

        <Separator orientation="vertical" />

        {/* Conversation detail */}
        <div className="flex-1 overflow-y-auto">
          <ConversationDetail
            conversationId={selectedConversation}
            botId={botId}
            onCorrect={handleCorrect}
          />
        </div>
      </div>

      {/* Correction dialog */}
      <CorrectionDialog
        open={correctionOpen}
        onOpenChange={setCorrectionOpen}
        botId={botId}
        question={correctionQuestion}
        originalAnswer={correctionOriginalAnswer}
      />
    </div>
  );
}
