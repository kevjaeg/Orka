import { task, logger } from "@trigger.dev/sdk";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { knowledgeSources, knowledgeChunks } from "@/db/schema";
import { createCrawl4AIClient } from "@/lib/crawl/crawl4ai";
import { splitText } from "@/lib/ai/chunking";
import { generateEmbeddings } from "@/lib/ai/embeddings";

/** Payload for the crawl-and-ingest orchestrator task. */
interface CrawlAndIngestPayload {
  /** The knowledge source ID to track progress. */
  sourceId: string;
  /** The bot ID this knowledge belongs to. */
  botId: string;
  /** The URL to crawl and ingest. */
  url: string;
}

/** Batch size for bulk inserting chunks into the database. */
const INSERT_BATCH_SIZE = 50;

/**
 * Trigger.dev orchestrator task: crawl a URL, chunk the content,
 * generate embeddings, and bulk-insert into the database.
 *
 * Pipeline: crawl -> chunk -> embed -> store
 *
 * Updates knowledge_sources.status throughout the pipeline:
 * - "processing" at start
 * - "completed" on success (with chunk_count)
 * - "failed" on any error (with error_message)
 */
export const crawlAndIngestTask = task({
  id: "crawl-and-ingest",
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 5000,
    maxTimeoutInMs: 30000,
  },
  run: async (payload: CrawlAndIngestPayload) => {
    const { sourceId, botId, url } = payload;

    logger.info("Starting crawl-and-ingest pipeline", {
      sourceId,
      botId,
      url,
    });

    // Mark source as processing
    await db
      .update(knowledgeSources)
      .set({ status: "processing" })
      .where(eq(knowledgeSources.id, sourceId));

    try {
      // Step 1: Crawl the URL
      logger.info("Step 1: Crawling URL", { url });
      const client = createCrawl4AIClient();
      const crawlResult = await client.crawl(url);

      logger.info("Crawl completed", {
        markdownLength: crawlResult.markdown.length,
        statusCode: crawlResult.statusCode,
      });

      // Step 2: Chunk the content
      logger.info("Step 2: Chunking content");
      const textChunks = splitText(crawlResult.markdown, {
        chunkSize: 500,
        overlap: 50,
      });

      if (textChunks.length === 0) {
        throw new Error("No chunks generated from crawled content");
      }

      logger.info("Chunking completed", { chunkCount: textChunks.length });

      // Step 3: Generate embeddings
      logger.info("Step 3: Generating embeddings");
      const chunkTexts = textChunks.map((chunk) => chunk.content);
      const embeddings = await generateEmbeddings(chunkTexts);

      logger.info("Embeddings generated", {
        embeddingCount: embeddings.length,
      });

      // Step 4: Bulk insert chunks in batches
      logger.info("Step 4: Storing chunks in database");
      let insertedCount = 0;

      for (let i = 0; i < textChunks.length; i += INSERT_BATCH_SIZE) {
        const batchChunks = textChunks.slice(i, i + INSERT_BATCH_SIZE);
        const batchEmbeddings = embeddings.slice(i, i + INSERT_BATCH_SIZE);

        const values = batchChunks.map((chunk, idx) => ({
          sourceId,
          botId,
          content: chunk.content,
          sectionTitle: chunk.sectionTitle ?? null,
          embedding: batchEmbeddings[idx],
          tokenCount: chunk.tokenCount,
          chunkIndex: chunk.index,
        }));

        await db.insert(knowledgeChunks).values(values);
        insertedCount += values.length;

        logger.info(`Inserted batch ${Math.floor(i / INSERT_BATCH_SIZE) + 1}`, {
          batchSize: values.length,
          totalInserted: insertedCount,
        });
      }

      // Mark source as completed
      await db
        .update(knowledgeSources)
        .set({
          status: "completed",
          chunkCount: insertedCount,
        })
        .where(eq(knowledgeSources.id, sourceId));

      logger.info("Pipeline completed successfully", {
        sourceId,
        totalChunks: insertedCount,
      });

      return {
        sourceId,
        chunkCount: insertedCount,
        status: "completed" as const,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      logger.error("Pipeline failed", { sourceId, error: errorMessage });

      // Mark source as failed
      await db
        .update(knowledgeSources)
        .set({
          status: "failed",
          errorMessage,
        })
        .where(eq(knowledgeSources.id, sourceId));

      throw error;
    }
  },
});
