import { task, logger } from "@trigger.dev/sdk";
import { eq } from "drizzle-orm";
import { PDFParse } from "pdf-parse";
import { db } from "@/db";
import { knowledgeSources, knowledgeChunks } from "@/db/schema";
import { downloadFromR2 } from "@/lib/storage/r2";
import { splitText } from "@/lib/ai/chunking";
import { generateEmbeddings } from "@/lib/ai/embeddings";

/** Payload for the process-pdf task. */
interface ProcessPdfPayload {
  /** The knowledge source ID to track progress. */
  sourceId: string;
  /** The bot ID this knowledge belongs to. */
  botId: string;
  /** The R2 object key for the uploaded PDF. */
  fileKey: string;
  /** Original filename for metadata. */
  filename: string;
}

/** Batch size for bulk inserting chunks into the database. */
const INSERT_BATCH_SIZE = 50;

/**
 * Trigger.dev task: Process a PDF file from R2 storage.
 *
 * Pipeline: download from R2 -> extract text -> chunk -> embed -> store
 *
 * Updates knowledge_sources.status throughout the pipeline:
 * - "processing" at start
 * - "completed" on success (with chunk_count)
 * - "failed" on any error (with error_message)
 */
export const processPdfTask = task({
  id: "process-pdf",
  retry: {
    maxAttempts: 2,
    factor: 2,
    minTimeoutInMs: 5000,
    maxTimeoutInMs: 30000,
  },
  run: async (payload: ProcessPdfPayload) => {
    const { sourceId, botId, fileKey, filename } = payload;

    logger.info("Starting PDF processing pipeline", {
      sourceId,
      botId,
      fileKey,
      filename,
    });

    // Mark source as processing
    await db
      .update(knowledgeSources)
      .set({ status: "processing" })
      .where(eq(knowledgeSources.id, sourceId));

    try {
      // Step 1: Download PDF from R2
      logger.info("Step 1: Downloading PDF from R2", { fileKey });
      const pdfBuffer = await downloadFromR2(fileKey);

      logger.info("PDF downloaded", { sizeBytes: pdfBuffer.length });

      // Step 2: Extract text from PDF using pdf-parse v2
      logger.info("Step 2: Extracting text from PDF");
      const parser = new PDFParse({ data: new Uint8Array(pdfBuffer) });
      const textResult = await parser.getText();
      const extractedText = textResult.text?.trim();
      const pageCount = textResult.total;

      // Clean up PDF.js worker
      await parser.destroy();

      if (!extractedText || extractedText.length === 0) {
        throw new Error(
          "No text could be extracted from the PDF. It may be image-based or empty."
        );
      }

      logger.info("Text extracted", {
        textLength: extractedText.length,
        pageCount,
      });

      // Step 3: Chunk the content
      logger.info("Step 3: Chunking extracted text");
      const textChunks = splitText(extractedText, {
        chunkSize: 500,
        overlap: 50,
      });

      if (textChunks.length === 0) {
        throw new Error("No chunks generated from extracted PDF text");
      }

      logger.info("Chunking completed", { chunkCount: textChunks.length });

      // Step 4: Generate embeddings
      logger.info("Step 4: Generating embeddings");
      const chunkTexts = textChunks.map((chunk) => chunk.content);
      const embeddings = await generateEmbeddings(chunkTexts);

      logger.info("Embeddings generated", {
        embeddingCount: embeddings.length,
      });

      // Step 5: Bulk insert chunks in batches
      logger.info("Step 5: Storing chunks in database");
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

        logger.info(
          `Inserted batch ${Math.floor(i / INSERT_BATCH_SIZE) + 1}`,
          {
            batchSize: values.length,
            totalInserted: insertedCount,
          }
        );
      }

      // Mark source as completed
      await db
        .update(knowledgeSources)
        .set({
          status: "completed",
          chunkCount: insertedCount,
        })
        .where(eq(knowledgeSources.id, sourceId));

      logger.info("PDF processing pipeline completed successfully", {
        sourceId,
        totalChunks: insertedCount,
        pageCount,
      });

      return {
        sourceId,
        chunkCount: insertedCount,
        pageCount,
        status: "completed" as const,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      logger.error("PDF processing pipeline failed", {
        sourceId,
        error: errorMessage,
      });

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
