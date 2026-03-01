import {
  pgTable,
  text,
  timestamp,
  integer,
  uuid,
  index,
  vector,
} from "drizzle-orm/pg-core";
import { bots } from "./bots";

/**
 * Knowledge sources -- tracks where knowledge was ingested from (URL, PDF, FAQ).
 */
export const knowledgeSources = pgTable("knowledge_sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  botId: uuid("bot_id")
    .notNull()
    .references(() => bots.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["url", "pdf", "faq"] }).notNull(),
  name: text("name").notNull(),
  url: text("url"),
  fileKey: text("file_key"),
  status: text("status", {
    enum: ["pending", "processing", "completed", "failed"],
  })
    .notNull()
    .default("pending"),
  errorMessage: text("error_message"),
  chunkCount: integer("chunk_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/**
 * Knowledge chunks -- individual text chunks with embeddings for RAG.
 * CRITICAL: Embedding dimension is 1024 for Mistral mistral-embed.
 */
export const knowledgeChunks = pgTable(
  "knowledge_chunks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sourceId: uuid("source_id")
      .notNull()
      .references(() => knowledgeSources.id, { onDelete: "cascade" }),
    botId: uuid("bot_id")
      .notNull()
      .references(() => bots.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    sectionTitle: text("section_title"),
    embedding: vector("embedding", { dimensions: 1024 }),
    tokenCount: integer("token_count"),
    chunkIndex: integer("chunk_index").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("knowledge_chunks_bot_id_idx").on(table.botId),
    index("knowledge_chunks_source_id_idx").on(table.sourceId),
    index("knowledge_chunks_embedding_idx")
      .using("hnsw", table.embedding.op("vector_cosine_ops")),
  ]
);
