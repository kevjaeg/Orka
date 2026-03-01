"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  MessageSquare,
  Users,
  TrendingUp,
  ThumbsUp,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MetricCard } from "@/components/dashboard/metric-card";
import { AnalyticsChart } from "@/components/dashboard/analytics-chart";

interface AnalyticsData {
  period: string;
  dailyCounts: Array<{ day: string; count: number }>;
  totalMessages: number;
  uniqueSessions: number;
  avgMessagesPerSession: number;
}

type Period = "7d" | "30d";

export default function AnalyticsPage() {
  const params = useParams<{ botId: string }>();
  const botId = params.botId;

  const [period, setPeriod] = useState<Period>("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadAnalytics = useCallback(
    async (selectedPeriod: Period) => {
      setIsLoading(true);
      try {
        const res = await fetch(
          `/api/analytics?botId=${botId}&period=${selectedPeriod}`
        );
        if (!res.ok) throw new Error("Fehler beim Laden.");
        const analyticsData: AnalyticsData = await res.json();
        setData(analyticsData);
      } catch (error) {
        console.error("Failed to load analytics:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [botId]
  );

  useEffect(() => {
    loadAnalytics(period);
  }, [period, loadAnalytics]);

  function handlePeriodChange(newPeriod: Period) {
    setPeriod(newPeriod);
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytik</h1>
          <p className="mt-1 text-muted-foreground">
            Nutzungsstatistiken fur Ihren Bot.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-lg" />
      </div>
    );
  }

  if (!data || data.totalMessages === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytik</h1>
          <p className="mt-1 text-muted-foreground">
            Nutzungsstatistiken fur Ihren Bot.
          </p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <div className="rounded-full bg-muted p-4">
            <BarChart3 className="h-10 w-10 text-muted-foreground" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">Noch keine Chats</h2>
          <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
            Teilen Sie Ihren Bot, um Daten zu sammeln. Die Statistiken werden
            hier angezeigt, sobald Besucher mit Ihrem Bot chatten.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytik</h1>
          <p className="mt-1 text-muted-foreground">
            Nutzungsstatistiken fur Ihren Bot.
          </p>
        </div>

        {/* Period toggle */}
        <div className="flex gap-1 rounded-lg border p-1">
          <Button
            variant={period === "7d" ? "default" : "ghost"}
            size="sm"
            onClick={() => handlePeriodChange("7d")}
          >
            7 Tage
          </Button>
          <Button
            variant={period === "30d" ? "default" : "ghost"}
            size="sm"
            onClick={() => handlePeriodChange("30d")}
          >
            30 Tage
          </Button>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Nachrichten gesamt"
          value={data.totalMessages.toLocaleString("de-DE")}
          icon={MessageSquare}
          description={`Letzte ${period === "7d" ? "7" : "30"} Tage`}
        />
        <MetricCard
          title="Einzigartige Sitzungen"
          value={data.uniqueSessions.toLocaleString("de-DE")}
          icon={Users}
          description={`Letzte ${period === "7d" ? "7" : "30"} Tage`}
        />
        <MetricCard
          title="Nachrichten / Sitzung"
          value={data.avgMessagesPerSession.toLocaleString("de-DE", {
            maximumFractionDigits: 1,
          })}
          icon={TrendingUp}
          description="Durchschnitt"
        />
        <MetricCard
          title="Zufriedenheit"
          value="--"
          icon={ThumbsUp}
          description="Bald verfugbar"
        />
      </div>

      {/* Line chart */}
      <AnalyticsChart data={data.dailyCounts} period={period} />
    </div>
  );
}
