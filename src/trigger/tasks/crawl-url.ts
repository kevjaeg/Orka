import { task, logger } from "@trigger.dev/sdk";
import { createCrawl4AIClient, type CrawlResult } from "@/lib/crawl/crawl4ai";

/** Payload for the crawl-url task. */
interface CrawlUrlPayload {
  /** The URL to crawl. */
  url: string;
  /** Optional Crawl4AI service URL override. */
  crawl4aiUrl?: string;
}

/**
 * Trigger.dev task: Crawl a URL and return Markdown content.
 *
 * Retries up to 3 times with exponential backoff on failure.
 * Handles timeouts, invalid URLs, and service unavailability.
 */
export const crawlUrlTask = task({
  id: "crawl-url",
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 2000,
    maxTimeoutInMs: 30000,
  },
  run: async (payload: CrawlUrlPayload): Promise<CrawlResult> => {
    const { url, crawl4aiUrl } = payload;

    logger.info("Starting URL crawl", { url });

    // Create client with optional override for the Crawl4AI service URL
    const client = crawl4aiUrl
      ? createCrawl4AIClient({ baseUrl: crawl4aiUrl })
      : createCrawl4AIClient();

    // Check service health first
    const isHealthy = await client.healthCheck();
    if (!isHealthy) {
      throw new Error(
        "Crawl4AI service is not available. Will retry if attempts remain."
      );
    }

    logger.info("Crawl4AI service is healthy, starting crawl", { url });

    const result = await client.crawl(url);

    logger.info("Crawl completed successfully", {
      url,
      markdownLength: result.markdown.length,
      statusCode: result.statusCode,
    });

    return result;
  },
});
