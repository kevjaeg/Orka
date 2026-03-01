/**
 * Crawl4AI HTTP API client.
 *
 * Communicates with a self-hosted Crawl4AI Docker instance to crawl
 * web pages and extract clean Markdown content.
 *
 * Default endpoint: http://localhost:11235 (local dev)
 * Production: Hetzner Frankfurt CX21 instance
 */

/** Configuration for the Crawl4AI client. */
interface Crawl4AIConfig {
  /** Base URL of the Crawl4AI service. */
  baseUrl: string;
  /** Optional API token for authentication. */
  apiToken?: string;
  /** Request timeout in milliseconds. Default: 60000 (60s). */
  timeoutMs?: number;
}

/** Response from the Crawl4AI crawl endpoint. */
interface CrawlResponse {
  success: boolean;
  result?: {
    markdown?: string;
    cleaned_html?: string;
    html?: string;
    media?: Record<string, unknown>;
    links?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    status_code?: number;
    response_headers?: Record<string, string>;
    error_message?: string;
  };
  error?: string;
}

/** Result of a successful crawl operation. */
export interface CrawlResult {
  /** Extracted Markdown content from the crawled page. */
  markdown: string;
  /** Page metadata (title, description, etc.) if available. */
  metadata: Record<string, unknown>;
  /** HTTP status code of the crawled page. */
  statusCode: number;
}

/**
 * Creates a Crawl4AI client configured for the given service endpoint.
 *
 * @param config - Client configuration. Falls back to CRAWL4AI_URL env var.
 * @returns Object with a `crawl` method for crawling URLs.
 */
export function createCrawl4AIClient(config?: Partial<Crawl4AIConfig>) {
  const baseUrl =
    config?.baseUrl || process.env.CRAWL4AI_URL || "http://localhost:11235";
  const apiToken = config?.apiToken || process.env.CRAWL4AI_API_TOKEN;
  const timeoutMs = config?.timeoutMs ?? 60000;

  /**
   * Crawl a URL and return extracted Markdown content.
   *
   * @param url - The URL to crawl.
   * @returns Extracted content as a CrawlResult.
   * @throws Error if the URL is invalid, the service is unavailable, or crawling fails.
   */
  async function crawl(url: string): Promise<CrawlResult> {
    // Validate URL format
    try {
      new URL(url);
    } catch {
      throw new Error(`Invalid URL provided: ${url}`);
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (apiToken) {
      headers["Authorization"] = `Bearer ${apiToken}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      response = await fetch(`${baseUrl}/crawl`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          urls: url,
          priority: 8,
        }),
        signal: controller.signal,
      });
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error(
          `Crawl4AI request timed out after ${timeoutMs}ms for URL: ${url}`
        );
      }
      throw new Error(
        `Crawl4AI service unavailable at ${baseUrl}: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `Crawl4AI returned HTTP ${response.status}: ${errorText}`
      );
    }

    const data = (await response.json()) as CrawlResponse;

    if (!data.success || !data.result) {
      throw new Error(
        `Crawl4AI crawl failed for ${url}: ${data.error || data.result?.error_message || "Unknown error"}`
      );
    }

    const markdown = data.result.markdown?.trim();
    if (!markdown) {
      throw new Error(
        `Crawl4AI returned empty content for URL: ${url}`
      );
    }

    return {
      markdown,
      metadata: (data.result.metadata as Record<string, unknown>) ?? {},
      statusCode: data.result.status_code ?? 200,
    };
  }

  /**
   * Check if the Crawl4AI service is healthy and responding.
   *
   * @returns True if the service is available, false otherwise.
   */
  async function healthCheck(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${baseUrl}/health`, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return response.ok;
    } catch {
      return false;
    }
  }

  return { crawl, healthCheck };
}

/** Default singleton Crawl4AI client instance. */
export const crawl4ai = createCrawl4AIClient();
