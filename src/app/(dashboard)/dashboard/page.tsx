import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq, desc, sql } from "drizzle-orm";
import { Bot as BotIcon } from "lucide-react";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users, bots, conversations, messages } from "@/db/schema";
import { getPlanConfig } from "@/lib/stripe/plans";
import { Progress } from "@/components/ui/progress";
import { BotCard } from "@/components/dashboard/bot-card";
import { CreateBotDialog } from "@/components/dashboard/create-bot-dialog";

export default async function DashboardPage() {
  // Auth check
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/sign-in");
  }

  // Get Orka user
  const [orkaUser] = await db
    .select()
    .from(users)
    .where(eq(users.authUserId, session.user.id))
    .limit(1);

  if (!orkaUser) {
    redirect("/sign-in");
  }

  // Get all bots for user
  const userBots = await db
    .select()
    .from(bots)
    .where(eq(bots.userId, orkaUser.id))
    .orderBy(desc(bots.createdAt));

  // Get today's message counts per bot
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let messageCountMap = new Map<string, number>();

  if (userBots.length > 0) {
    const botIds = userBots.map((b) => b.id);
    const messageCounts = await db
      .select({
        botId: conversations.botId,
        count: sql<number>`count(${messages.id})::int`,
      })
      .from(messages)
      .innerJoin(conversations, eq(messages.conversationId, conversations.id))
      .where(
        sql`${conversations.botId} IN (${sql.join(
          botIds.map((id) => sql`${id}::uuid`),
          sql`, `
        )}) AND ${messages.createdAt} >= ${today.toISOString()}`
      )
      .groupBy(conversations.botId);

    messageCountMap = new Map(
      messageCounts.map((mc) => [mc.botId, mc.count])
    );
  }

  const planConfig = getPlanConfig(orkaUser.plan);
  const messageUsagePercent =
    planConfig.messageLimit > 0
      ? Math.min(
          (orkaUser.messageCountThisMonth / planConfig.messageLimit) * 100,
          100
        )
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Ubersicht
          </h1>
          <p className="mt-1 text-muted-foreground">
            Willkommen bei Orka. Hier sehen Sie Ihre Bots und Aktivitaten.
          </p>
        </div>
        <CreateBotDialog />
      </div>

      {/* Plan usage */}
      <div className="rounded-lg border p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Nachrichten diesen Monat</span>
          <span className="text-muted-foreground">
            {orkaUser.messageCountThisMonth.toLocaleString("de-DE")} /{" "}
            {planConfig.messageLimit === Infinity
              ? "Unbegrenzt"
              : planConfig.messageLimit.toLocaleString("de-DE")}
          </span>
        </div>
        <Progress value={messageUsagePercent} className="mt-2 h-2" />
        <p className="mt-1 text-xs text-muted-foreground">
          Plan: {planConfig.name}
        </p>
      </div>

      {/* Bot grid or empty state */}
      {userBots.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <div className="rounded-full bg-muted p-4">
            <BotIcon className="h-10 w-10 text-muted-foreground" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">
            Erstellen Sie Ihren ersten Chatbot
          </h2>
          <p className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
            Erstellen Sie einen KI-Chatbot, trainieren Sie ihn mit Ihrem Wissen
            und betten Sie ihn auf Ihrer Website ein.
          </p>
          <div className="mt-6">
            <CreateBotDialog />
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {userBots.map((bot) => (
            <BotCard
              key={bot.id}
              id={bot.id}
              name={bot.name}
              slug={bot.slug}
              isActive={bot.isActive}
              messagesToday={messageCountMap.get(bot.id) ?? 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
