/**
 * pgvector RAG (Retrieval-Augmented Generation) module.
 *
 * Performs cosine similarity search against knowledge_chunks embeddings
 * to find the most relevant chunks for a given query.
 *
 * Uses the HNSW index with vector_cosine_ops for fast approximate
 * nearest-neighbor search.
 *
 * @module
 */

import { desc, sql, and, eq, gt } from "drizzle-orm";
import { cosineDistance } from "drizzle-orm/sql";
import { db } from "@/db";
import { knowledgeChunks } from "@/db/schema";
import { generateEmbedding } from "./embeddings";

/** A knowledge chunk with its similarity score. */
export interface RelevantChunk {
  /** The chunk's database ID. */
  id: string;
  /** The text content of the chunk. */
  content: string;
  /** The source ID this chunk belongs to. */
  sourceId: string;
  /** The bot ID this chunk belongs to. */
  botId: string;
  /** The section title, if available. */
  sectionTitle: string | null;
  /** Cosine similarity score (0 to 1, higher = more similar). */
  similarity: number;
}

/** Options for the similarity search. */
export interface FindChunksOptions {
  /** Maximum number of chunks to return. Default: 5. */
  limit?: number;
  /** Minimum similarity threshold (0 to 1). Default: 0.7. */
  similarityThreshold?: number;
}

/**
 * Find the most relevant knowledge chunks for a given query.
 *
 * Generates an embedding for the query text, then performs a cosine
 * similarity search against all chunks belonging to the specified bot.
 *
 * @param botId - The bot ID to search chunks for.
 * @param query - The search query text.
 * @param options - Search configuration (limit, threshold).
 * @returns Array of relevant chunks sorted by similarity (highest first).
 *
 * @example
 * ```ts
 * const chunks = await findRelevantChunks(
 *   "bot-uuid",
 *   "How do I reset my password?",
 *   { limit: 5, similarityThreshold: 0.7 }
 * );
 * ```
 */
export async function findRelevantChunks(
  botId: string,
  query: string,
  options?: FindChunksOptions
): Promise<RelevantChunk[]> {
  const limit = options?.limit ?? 5;
  const similarityThreshold = options?.similarityThreshold ?? 0.7;

  // Generate embedding for the query
  const queryEmbedding = await generateEmbedding(query);

  // Cosine distance: 0 = identical, 2 = opposite.
  // Similarity = 1 - distance. So we need distance < (1 - threshold).
  const distance = cosineDistance(knowledgeChunks.embedding, queryEmbedding);
  const similarity = sql<number>`1 - ${distance}`;

  const results = await db
    .select({
      id: knowledgeChunks.id,
      content: knowledgeChunks.content,
      sourceId: knowledgeChunks.sourceId,
      botId: knowledgeChunks.botId,
      sectionTitle: knowledgeChunks.sectionTitle,
      similarity,
    })
    .from(knowledgeChunks)
    .where(
      and(
        eq(knowledgeChunks.botId, botId),
        gt(similarity, similarityThreshold)
      )
    )
    .orderBy(desc(similarity))
    .limit(limit);

  return results.map((row) => ({
    id: row.id,
    content: row.content,
    sourceId: row.sourceId,
    botId: row.botId,
    sectionTitle: row.sectionTitle,
    similarity: Number(row.similarity),
  }));
}
