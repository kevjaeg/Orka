/**
 * RecursiveCharacterTextSplitter for Markdown-aware text chunking.
 *
 * Splits text into chunks of approximately `chunkSize` tokens with
 * `overlap` tokens of overlap between consecutive chunks.
 *
 * Token approximation: 1 token ~= 4 characters (standard English estimate).
 *
 * Splitting hierarchy (Markdown-aware):
 * 1. Double newlines (paragraph boundaries)
 * 2. Markdown headers (## etc.)
 * 3. Single newlines
 * 4. Sentences (period + space)
 * 5. Spaces (word boundaries)
 * 6. Character-level (last resort)
 */

/** Configuration for the text splitter. */
export interface ChunkingOptions {
  /** Target chunk size in tokens. Default: 500. */
  chunkSize?: number;
  /** Number of overlapping tokens between consecutive chunks. Default: 50. */
  overlap?: number;
  /** Characters per token ratio for approximation. Default: 4. */
  charsPerToken?: number;
}

/** A chunk of text with metadata. */
export interface TextChunk {
  /** The text content of this chunk. */
  content: string;
  /** Zero-based index of this chunk in the sequence. */
  index: number;
  /** Approximate token count of this chunk. */
  tokenCount: number;
  /** The section title (Markdown header) this chunk falls under, if any. */
  sectionTitle?: string;
}

/** Markdown-aware separators ordered from most to least preferred. */
const SEPARATORS = [
  "\n\n",      // Paragraph boundaries
  "\n# ",      // H1 headers
  "\n## ",     // H2 headers
  "\n### ",    // H3 headers
  "\n#### ",   // H4 headers
  "\n##### ",  // H5 headers
  "\n###### ", // H6 headers
  "\n```",     // Code block boundaries
  "\n",        // Single newlines
  ". ",        // Sentence boundaries
  "? ",        // Question mark boundaries
  "! ",        // Exclamation boundaries
  " ",         // Word boundaries
  "",          // Character-level (last resort)
];

/**
 * Approximate token count for a string.
 *
 * @param text - The text to count tokens for.
 * @param charsPerToken - Characters per token ratio. Default: 4.
 * @returns Approximate token count.
 */
export function estimateTokenCount(text: string, charsPerToken = 4): number {
  return Math.ceil(text.length / charsPerToken);
}

/**
 * Extract the last Markdown header from a text fragment.
 *
 * @param text - The text to search for headers.
 * @returns The last header found, or undefined.
 */
function extractLastHeader(text: string): string | undefined {
  const headerRegex = /^#{1,6}\s+(.+)$/gm;
  let lastMatch: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;

  while ((match = headerRegex.exec(text)) !== null) {
    lastMatch = match;
  }

  return lastMatch?.[1]?.trim();
}

/**
 * Split text by a separator while keeping the separator attached to pieces.
 *
 * @param text - The text to split.
 * @param separator - The separator string.
 * @returns Array of text pieces.
 */
function splitBySeparator(text: string, separator: string): string[] {
  if (separator === "") {
    return text.split("");
  }
  // Split and filter out empty strings
  return text.split(separator).filter((piece) => piece.length > 0);
}

/**
 * Recursively split text into pieces that fit within the target size.
 *
 * @param text - The text to split.
 * @param maxChars - Maximum characters per piece.
 * @param separatorIndex - Current index into the SEPARATORS array.
 * @returns Array of text pieces.
 */
function recursiveSplit(
  text: string,
  maxChars: number,
  separatorIndex: number
): string[] {
  // Base case: text fits in a single chunk
  if (text.length <= maxChars) {
    return [text];
  }

  // If we've exhausted all separators, hard-split at maxChars
  if (separatorIndex >= SEPARATORS.length) {
    const pieces: string[] = [];
    for (let i = 0; i < text.length; i += maxChars) {
      pieces.push(text.slice(i, i + maxChars));
    }
    return pieces;
  }

  const separator = SEPARATORS[separatorIndex];
  const parts = splitBySeparator(text, separator);

  // If splitting didn't help, try the next separator
  if (parts.length <= 1) {
    return recursiveSplit(text, maxChars, separatorIndex + 1);
  }

  const result: string[] = [];
  let currentPiece = "";

  for (const part of parts) {
    const candidateLength =
      currentPiece.length > 0
        ? currentPiece.length + separator.length + part.length
        : part.length;

    if (candidateLength <= maxChars) {
      // Append to current piece
      currentPiece =
        currentPiece.length > 0
          ? currentPiece + separator + part
          : part;
    } else {
      // Flush current piece if non-empty
      if (currentPiece.length > 0) {
        result.push(currentPiece);
      }
      // If the part itself exceeds max, recursively split it
      if (part.length > maxChars) {
        const subParts = recursiveSplit(part, maxChars, separatorIndex + 1);
        result.push(...subParts);
        currentPiece = "";
      } else {
        currentPiece = part;
      }
    }
  }

  // Don't forget the last accumulated piece
  if (currentPiece.length > 0) {
    result.push(currentPiece);
  }

  return result;
}

/**
 * Split text into chunks with overlap, respecting Markdown structure.
 *
 * @param text - The text to split.
 * @param options - Chunking configuration.
 * @returns Array of TextChunk objects.
 *
 * @example
 * ```ts
 * const chunks = splitText(markdownContent, { chunkSize: 500, overlap: 50 });
 * console.log(chunks.length, chunks[0].content);
 * ```
 */
export function splitText(
  text: string,
  options?: ChunkingOptions
): TextChunk[] {
  const chunkSize = options?.chunkSize ?? 500;
  const overlap = options?.overlap ?? 50;
  const charsPerToken = options?.charsPerToken ?? 4;

  // Handle edge cases
  if (!text || text.trim().length === 0) {
    return [];
  }

  const maxChars = chunkSize * charsPerToken;
  const overlapChars = overlap * charsPerToken;

  // If the entire text fits in a single chunk, return it directly
  if (text.length <= maxChars) {
    return [
      {
        content: text,
        index: 0,
        tokenCount: estimateTokenCount(text, charsPerToken),
        sectionTitle: extractLastHeader(text),
      },
    ];
  }

  // Recursively split the text into manageable pieces
  const pieces = recursiveSplit(text, maxChars, 0);

  // Now assemble chunks with overlap
  const chunks: TextChunk[] = [];
  let allText = ""; // Tracks all text processed so far for header extraction

  for (let i = 0; i < pieces.length; i++) {
    let chunkContent: string;

    if (i === 0) {
      // First chunk: no overlap prefix
      chunkContent = pieces[i];
    } else {
      // Add overlap from the end of the previous chunk
      const previousContent = pieces[i - 1];
      const overlapText = previousContent.slice(-overlapChars);
      chunkContent = overlapText + pieces[i];

      // Trim if adding overlap made it too long (beyond 20% tolerance)
      const toleranceChars = maxChars * 1.2;
      if (chunkContent.length > toleranceChars) {
        chunkContent = chunkContent.slice(0, Math.floor(toleranceChars));
      }
    }

    allText += pieces[i];

    chunks.push({
      content: chunkContent,
      index: i,
      tokenCount: estimateTokenCount(chunkContent, charsPerToken),
      sectionTitle: extractLastHeader(allText),
    });
  }

  return chunks;
}
