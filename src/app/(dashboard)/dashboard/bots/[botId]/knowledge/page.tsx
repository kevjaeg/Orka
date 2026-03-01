"use client";

import { useCallback, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { SourceList } from "@/components/knowledge/source-list";
import { UrlCrawlerForm } from "@/components/knowledge/url-crawler-form";
import { PdfUploader } from "@/components/knowledge/pdf-uploader";
import { FaqEditor } from "@/components/knowledge/faq-editor";

export default function KnowledgePage() {
  const params = useParams<{ botId: string }>();
  const botId = params.botId;
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/bots">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Wissensquellen
          </h1>
          <p className="text-sm text-muted-foreground">
            Füttern Sie Ihren Bot mit Wissen aus URLs, PDFs und FAQs.
          </p>
        </div>
      </div>

      <Tabs defaultValue="urls" className="space-y-4">
        <TabsList>
          <TabsTrigger value="urls">URLs</TabsTrigger>
          <TabsTrigger value="pdfs">PDFs</TabsTrigger>
          <TabsTrigger value="faqs">FAQs</TabsTrigger>
        </TabsList>

        <TabsContent value="urls" className="space-y-4">
          <UrlCrawlerForm botId={botId} onSuccess={triggerRefresh} />
        </TabsContent>

        <TabsContent value="pdfs" className="space-y-4">
          <PdfUploader botId={botId} onSuccess={triggerRefresh} />
        </TabsContent>

        <TabsContent value="faqs" className="space-y-4">
          <FaqEditor botId={botId} onSourceChange={triggerRefresh} />
        </TabsContent>
      </Tabs>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Alle Quellen</h2>
        <SourceList botId={botId} refreshKey={refreshKey} />
      </div>
    </div>
  );
}
