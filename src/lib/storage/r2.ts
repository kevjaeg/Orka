/**
 * Cloudflare R2 Storage Client (S3-compatible).
 *
 * Configured for EU-region bucket to comply with GDPR data residency.
 * Used for storing uploaded PDF files before processing.
 *
 * @module
 */

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

/** R2 configuration from environment variables. */
function getR2Config() {
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const endpoint = process.env.R2_ENDPOINT;
  const bucketName = process.env.R2_BUCKET_NAME;

  if (!accessKeyId || !secretAccessKey || !endpoint || !bucketName) {
    throw new Error(
      "R2 environment variables are not fully configured. " +
        "Required: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ENDPOINT, R2_BUCKET_NAME"
    );
  }

  return { accessKeyId, secretAccessKey, endpoint, bucketName };
}

/** Create the S3-compatible client for Cloudflare R2. */
function createR2Client(): S3Client {
  const config = getR2Config();

  return new S3Client({
    region: "auto",
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

/** Lazily initialized R2 client singleton. */
let _r2Client: S3Client | null = null;

function getR2Client(): S3Client {
  if (!_r2Client) {
    _r2Client = createR2Client();
  }
  return _r2Client;
}

/**
 * Upload a file to Cloudflare R2.
 *
 * @param key - The object key (path) in the bucket.
 * @param body - The file content as a Buffer.
 * @param contentType - The MIME type of the file.
 * @returns The object key of the uploaded file.
 */
export async function uploadToR2(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const config = getR2Config();
  const client = getR2Client();

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucketName,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  return key;
}

/**
 * Download a file from Cloudflare R2.
 *
 * @param key - The object key (path) in the bucket.
 * @returns The file content as a Buffer.
 */
export async function downloadFromR2(key: string): Promise<Buffer> {
  const config = getR2Config();
  const client = getR2Client();

  const response = await client.send(
    new GetObjectCommand({
      Bucket: config.bucketName,
      Key: key,
    })
  );

  if (!response.Body) {
    throw new Error(`R2 returned empty body for key: ${key}`);
  }

  // Convert the readable stream to a Buffer
  const chunks: Uint8Array[] = [];
  const stream = response.Body as AsyncIterable<Uint8Array>;
  for await (const chunk of stream) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

/**
 * Delete a file from Cloudflare R2.
 *
 * @param key - The object key (path) in the bucket.
 */
export async function deleteFromR2(key: string): Promise<void> {
  const config = getR2Config();
  const client = getR2Client();

  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucketName,
      Key: key,
    })
  );
}

/**
 * Generate a structured R2 object key for a PDF file.
 * Key format: {botId}/{sourceId}/{filename}
 * This keeps files organized and avoids PII in the key.
 *
 * @param botId - The bot ID.
 * @param sourceId - The knowledge source ID.
 * @param filename - The original filename.
 * @returns The structured object key.
 */
export function generatePdfKey(
  botId: string,
  sourceId: string,
  filename: string
): string {
  // Sanitize filename: remove path separators and special characters
  const sanitized = filename
    .replace(/[/\\:*?"<>|]/g, "_")
    .replace(/\s+/g, "_");

  return `pdfs/${botId}/${sourceId}/${sanitized}`;
}
