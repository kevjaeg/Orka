/**
 * Mistral Chat Module.
 *
 * Provides the Mistral AI provider configured for chat completions
 * using the Vercel AI SDK (@ai-sdk/mistral).
 *
 * Uses `mistral-small-latest` for fast, cost-efficient chat responses.
 *
 * @module
 */

import { createMistral } from "@ai-sdk/mistral";

/** The Mistral chat model identifier. */
export const CHAT_MODEL = "mistral-small-latest";

/**
 * Creates a Mistral provider instance configured with the API key
 * from the environment for chat completions.
 *
 * @returns Configured Mistral provider.
 * @throws Error if MISTRAL_API_KEY is not set.
 */
export function getMistralChatProvider() {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (!apiKey) {
    throw new Error(
      "MISTRAL_API_KEY environment variable is not set. " +
        "Get your API key from https://console.mistral.ai/"
    );
  }
  return createMistral({ apiKey });
}
