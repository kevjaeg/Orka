import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { HostedChat } from "./hosted-chat";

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

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  // Validate slug format before making API call
  if (!isValidSlug(slug)) {
    return { title: "Chat nicht gefunden" };
  }

  const bot = await fetchBotBySlug(slug);

  if (!bot) {
    return { title: "Chat nicht gefunden" };
  }

  return {
    title: `Chat mit ${bot.name}`,
    robots: { index: false, follow: false },
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]([a-z0-9-]{0,198}[a-z0-9])?$/.test(slug);
}

async function fetchBotBySlug(slug: string): Promise<PublicBot | null> {
  try {
    // Server-side data fetch: use DB directly to avoid extra HTTP hop
    const { eq } = await import("drizzle-orm");
    const { db } = await import("@/db");
    const { bots } = await import("@/db/schema");

    const [bot] = await db
      .select({
        id: bots.id,
        slug: bots.slug,
        name: bots.name,
        welcomeMessage: bots.welcomeMessage,
        color: bots.widgetColor,
        position: bots.widgetPosition,
        isActive: bots.isActive,
      })
      .from(bots)
      .where(eq(bots.slug, slug))
      .limit(1);

    if (!bot) return null;
    return bot;
  } catch (error) {
    console.error(
      "[chat/slug] fetchBotBySlug error:",
      error instanceof Error ? error.message : String(error)
    );
    return null;
  }
}

// ---------------------------------------------------------------------------
// Page component (Server Component)
// ---------------------------------------------------------------------------

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ embed?: string }>;
}) {
  const { slug } = await params;
  const { embed } = await searchParams;

  // Validate slug
  if (!isValidSlug(slug)) {
    notFound();
  }

  // Load bot data
  const bot = await fetchBotBySlug(slug);

  if (!bot) {
    notFound();
  }

  const isEmbed = embed === "true";

  return (
    <HostedChat
      bot={bot}
      isEmbed={isEmbed}
    />
  );
}
