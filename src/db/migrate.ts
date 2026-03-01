import { neon } from "@neondatabase/serverless";

/**
 * Enables the pgvector extension on the Neon database.
 * Run this before applying Drizzle migrations that use vector columns.
 *
 * Usage: npx tsx src/db/migrate.ts
 */
async function enableExtensions() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL environment variable is not set.");
  }

  const sql = neon(process.env.DATABASE_URL);

  console.log("Enabling pgvector extension...");
  await sql`CREATE EXTENSION IF NOT EXISTS vector`;
  console.log("pgvector extension enabled.");

  const result =
    await sql`SELECT extname FROM pg_extension WHERE extname = 'vector'`;
  console.log("Verification:", result);
}

enableExtensions().catch((error) => {
  console.error("Failed to enable extensions:", error);
  process.exit(1);
});
