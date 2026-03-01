/**
 * Mistral Embeddings Module.
 *
 * Generates text embeddings using the Mistral `mistral-embed` model
 * via the Vercel AI SDK (@ai-sdk/mistral).
 *
 * CRITICAL: mistral-embed produces 1024-dimension vectors.
 * The pgvector column must be vector(1024), NOT 1536.
 *
 * @module
 */

import { embed, embedMany } from "ai";
import { createMistral } from "@ai-sdk/mistral";

/** Maximum number of texts per Mistral embedding API call. */
const MAX_BATCH_SIZE = 100;

/** Expected embedding dimensions for mistral-embed. */
export const EMBEDDING_DIMENSIONS = 1024;

/** The Mistral embedding model identifier. */
export const EMBEDDING_MODEL = "mistral-embed";

/**
 * Creates a Mistral provider instance configured with the API key
 * from the environment.
 */
function getMistralProvider() {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    throw new Error(
      "MISTRAL_API_KEY environment variable is not set. " +
        "Get your API key from https://console.mistral.ai/"
    );
  }
  return createMistral({ apiKey });
}

/**
 * Generate an embedding vector for a single text.
 *
 * @param text - The text to embed.
 * @returns A 1024-dimension embedding vector as number[].
 * @throws Error if the Mistral API call fails.
 *
 * @example
 * ```ts
 * const vector = await generateEmbedding("Hallo Welt");
 * console.log(vector.length); // 1024
 * ```
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const mistral = getMistralProvider();

  try {
    const result = await embed({
      model: mistral.embeddingModel(EMBEDDING_MODEL),
      value: text,
    });

    const embedding = result.embedding as number[];

    if (embedding.length !== EMBEDDING_DIMENSIONS) {
      throw new Error(
        `Unexpected embedding dimensions: got ${embedding.length}, ` +
          `expected ${EMBEDDING_DIMENSIONS}. Verify the model is ${EMBEDDING_MODEL}.`
      );
    }

    return embedding;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(
        `Mistral embedding failed for text (${text.slice(0, 50)}...): ${error.message}`
      );
    }
    throw new Error(
      `Mistral embedding failed: ${String(error)}`
    );
  }
}

/**
 * Generate embedding vectors for multiple texts.
 *
 * Automatically splits batches larger than 100 texts into multiple
 * API calls to respect the Mistral API limit.
 *
 * @param texts - Array of texts to embed.
 * @returns Array of 1024-dimension embedding vectors, one per input text.
 * @throws Error if any Mistral API call fails.
 *
 * @example
 * ```ts
 * const vectors = await generateEmbeddings(["Hello", "World", "Test"]);
 * console.log(vectors.length); // 3
 * console.log(vectors[0].length); // 1024
 * ```
 */
export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const mistral = getMistralProvider();
  const allEmbeddings: number[][] = [];

  // Process in batches of MAX_BATCH_SIZE
  for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
    const batch = texts.slice(i, i + MAX_BATCH_SIZE);

    try {
      const result = await embedMany({
        model: mistral.embeddingModel(EMBEDDING_MODEL),
        values: batch,
      });

      const batchEmbeddings = result.embeddings as number[][];

      // Validate dimensions for the first embedding in each batch
      if (batchEmbeddings.length > 0) {
        const firstDim = batchEmbeddings[0].length;
        if (firstDim !== EMBEDDING_DIMENSIONS) {
          throw new Error(
            `Unexpected embedding dimensions: got ${firstDim}, ` +
              `expected ${EMBEDDING_DIMENSIONS}. Verify the model is ${EMBEDDING_MODEL}.`
          );
        }
      }

      allEmbeddings.push(...batchEmbeddings);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(
          `Mistral batch embedding failed (batch starting at index ${i}): ${error.message}`
        );
      }
      throw new Error(
        `Mistral batch embedding failed: ${String(error)}`
      );
    }
  }

  return allEmbeddings;
}
