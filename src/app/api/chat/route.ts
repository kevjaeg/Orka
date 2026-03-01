/**
 * POST /api/chat -- Public streaming chat endpoint.
 *
 * Accepts { messages, botId, sessionId } and returns a streaming
 * Mistral AI response with RAG-powered knowledge retrieval.
 *
 * NO auth check -- this endpoint is public for website visitors.
 * Rate limited via Upstash Redis (20 req/min per sessionId).
 *
 * DSGVO: Never logs user message contents. Only logs metadata
 * (botId, sessionId, latencyMs). All responses include
 * X-Data-Privacy: eu header.
 *
 * @module
 */

import { NextRequest, NextResponse } from "next/server";
import {
  streamText,
  tool,
  convertToModelMessages,
  stepCountIs,
  type UIMessage,
} from "ai";
import { z } from "zod/v4";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  bots,
  users,
  conversations,
  messages as messagesTable,
} from "@/db/schema";
import { findRelevantChunks, type RelevantChunk } from "@/lib/ai/rag";
import { getMistralChatProvider, CHAT_MODEL } from "@/lib/ai/chat";
import { PLANS, type PlanName } from "@/lib/stripe/plans";

// ---------------------------------------------------------------------------
// Rate limiter (lazy singleton)
// ---------------------------------------------------------------------------

let _ratelimit: Ratelimit | null = null;

function getRatelimit(): Ratelimit {
  if (!_ratelimit) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) {
      throw new Error(
        "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN must be set."
      );
    }
    _ratelimit = new Ratelimit({
      redis: new Redis({ url, token }),
      limiter: Ratelimit.slidingWindow(20, "1 m"),
      analytics: false,
      prefix: "orka:chat",
    });
  }
  return _ratelimit;
}

// ---------------------------------------------------------------------------
// POST handler
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest): Promise<Response> {
  const startTime = Date.now();

  try {
    // 1. Parse body
    const body = (await req.json()) as Record<string, unknown>;

    const botId = typeof body.botId === "string" ? body.botId : null;
    const sessionId = typeof body.sessionId === "string" ? body.sessionId : null;
    const rawMessages = Array.isArray(body.messages) ? body.messages : null;

    if (!botId || !sessionId || !rawMessages) {
      return NextResponse.json(
        { error: "invalid_request", details: "botId, sessionId, and messages are required." },
        { status: 400, headers: { "X-Data-Privacy": "eu" } }
      );
    }

    // Validate botId is UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(botId)) {
      return NextResponse.json(
        { error: "invalid_request", details: "botId must be a valid UUID." },
        { status: 400, headers: { "X-Data-Privacy": "eu" } }
      );
    }

    if (sessionId.length > 128) {
      return NextResponse.json(
        { error: "invalid_request", details: "sessionId must be 128 characters or less." },
        { status: 400, headers: { "X-Data-Privacy": "eu" } }
      );
    }

    // 2. Rate limit check
    const ratelimit = getRatelimit();
    const { success: rateLimitOk, reset } = await ratelimit.limit(sessionId);

    if (!rateLimitOk) {
      const retryAfterSeconds = Math.ceil((reset - Date.now()) / 1000);
      return NextResponse.json(
        { error: "rate_limit_exceeded" },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfterSeconds),
            "X-Data-Privacy": "eu",
          },
        }
      );
    }

    // 3. Load bot and verify it exists + is active
    const [bot] = await db
      .select({
        id: bots.id,
        userId: bots.userId,
        systemPrompt: bots.systemPrompt,
        isActive: bots.isActive,
        model: bots.model,
        temperature: bots.temperature,
      })
      .from(bots)
      .where(eq(bots.id, botId))
      .limit(1);

    if (!bot) {
      return NextResponse.json(
        { error: "bot_not_found" },
        { status: 404, headers: { "X-Data-Privacy": "eu" } }
      );
    }

    if (!bot.isActive) {
      return NextResponse.json(
        { error: "bot_inactive" },
        { status: 404, headers: { "X-Data-Privacy": "eu" } }
      );
    }

    // 4. Plan enforcement -- check message limit
    const [owner] = await db
      .select({
        id: users.id,
        plan: users.plan,
        messageCountThisMonth: users.messageCountThisMonth,
        messageLimit: users.messageLimit,
      })
      .from(users)
      .where(eq(users.id, bot.userId))
      .limit(1);

    if (owner) {
      const planConfig = PLANS[(owner.plan as PlanName) ?? "free"] ?? PLANS.free;
      const effectiveLimit = owner.messageLimit ?? planConfig.messageLimit;
      if (owner.messageCountThisMonth >= effectiveLimit) {
        return NextResponse.json(
          { error: "limit_reached", upgrade_url: "/billing" },
          { status: 402, headers: { "X-Data-Privacy": "eu" } }
        );
      }
    }

    // 5. Build system prompt
    const systemPrompt =
      bot.systemPrompt ||
      "Du bist ein hilfreicher Assistent. Antworte präzise und freundlich.";

    // 6. Convert UIMessages to ModelMessages for streamText
    const uiMessages = rawMessages as UIMessage[];
    const modelMessages = await convertToModelMessages(uiMessages);

    // Temperature is stored as integer 0-10 in the DB, convert to 0.0-1.0
    const temperature = (bot.temperature ?? 7) / 10;

    // Track used chunk IDs from tool calls
    const usedChunkIds: string[] = [];

    // Extract last user message text for persistence
    const lastUserText = extractLastUserText(uiMessages);

    // 7. Prepare Mistral provider and stream response
    const mistral = getMistralChatProvider();

    const result = streamText({
      model: mistral(bot.model || CHAT_MODEL),
      system: systemPrompt,
      messages: modelMessages,
      temperature,
      stopWhen: stepCountIs(3),
      tools: {
        searchKnowledge: tool({
          description:
            "Search the knowledge base for information relevant to the user's question. " +
            "Use this tool whenever the user asks a question that might be answered by the bot's knowledge base.",
          inputSchema: z.object({
            query: z
              .string()
              .describe("The search query to find relevant knowledge"),
          }),
          execute: async ({ query }: { query: string }) => {
            const chunks = await findRelevantChunks(botId, query, {
              limit: 5,
              similarityThreshold: 0.3,
            });

            if (chunks.length === 0) {
              return {
                found: false as const,
                context:
                  "No relevant information found in the knowledge base.",
              };
            }

            // Collect chunk IDs for persistence
            for (const chunk of chunks) {
              usedChunkIds.push(chunk.id);
            }

            const context = chunks
              .map(
                (chunk: RelevantChunk, i: number) =>
                  `[Source ${i + 1}]${chunk.sectionTitle ? ` (${chunk.sectionTitle})` : ""}: ${chunk.content}`
              )
              .join("\n\n");

            return {
              found: true as const,
              context,
              chunkCount: chunks.length,
            };
          },
        }),
      },
      onFinish: async ({ text }) => {
        // Persist conversation and messages (TASK-016)
        try {
          const latencyMs = Date.now() - startTime;

          // Find or create conversation for this sessionId + botId
          const existingConvos = await db
            .select({ id: conversations.id })
            .from(conversations)
            .where(eq(conversations.sessionId, sessionId))
            .limit(1);

          let conversationId: string;

          if (existingConvos.length > 0) {
            conversationId = existingConvos[0].id;
          } else {
            const [newConvo] = await db
              .insert(conversations)
              .values({
                botId,
                sessionId,
                messageCount: 0,
              })
              .returning({ id: conversations.id });
            conversationId = newConvo.id;
          }

          // Insert user message (only the last one for this exchange)
          if (lastUserText) {
            await db.insert(messagesTable).values({
              conversationId,
              role: "user" as const,
              content: lastUserText,
            });
          }

          // Insert assistant message with sources and latency
          if (text) {
            await db.insert(messagesTable).values({
              conversationId,
              role: "assistant" as const,
              content: text,
              sources: usedChunkIds.length > 0 ? usedChunkIds : null,
              latencyMs,
            });
          }

          // Update conversation message count and last message timestamp
          await db
            .update(conversations)
            .set({
              messageCount: sql`${conversations.messageCount} + 1`,
              lastMessageAt: new Date(),
            })
            .where(eq(conversations.id, conversationId));

          // Increment user's monthly message count
          if (owner) {
            await db
              .update(users)
              .set({
                messageCountThisMonth: sql`${users.messageCountThisMonth} + 1`,
              })
              .where(eq(users.id, owner.id));
          }

          // Log metadata only (DSGVO compliance -- no message content)
          console.log(
            `[chat] botId=${botId} sessionId=${sessionId} latencyMs=${latencyMs} chunks=${usedChunkIds.length}`
          );
        } catch (persistError) {
          // Persistence errors should not break the chat stream
          console.error(
            `[chat] persistence error botId=${botId} sessionId=${sessionId}:`,
            persistError instanceof Error
              ? persistError.message
              : String(persistError)
          );
        }
      },
    });

    // Return streaming UI message response with DSGVO header
    return result.toUIMessageStreamResponse({
      status: 200,
      headers: {
        "X-Data-Privacy": "eu",
      },
    });
  } catch (error) {
    console.error(
      "[chat] unexpected error:",
      error instanceof Error ? error.message : String(error)
    );
    return NextResponse.json(
      { error: "internal_error" },
      { status: 500, headers: { "X-Data-Privacy": "eu" } }
    );
  }
}

// ---------------------------------------------------------------------------
// OPTIONS handler (CORS preflight)
// ---------------------------------------------------------------------------

export async function OPTIONS(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      "X-Data-Privacy": "eu",
    },
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract the text content of the last user message from UIMessages.
 * Used for persisting the user's input in the messages table.
 */
function extractLastUserText(messages: UIMessage[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (msg.role === "user") {
      // Extract text from parts
      for (const part of msg.parts) {
        if (part.type === "text") {
          return part.text;
        }
      }
    }
  }
  return null;
}
