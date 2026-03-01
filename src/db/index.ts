import { neon } from "@neondatabase/serverless";
import { drizzle, NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

/**
 * Drizzle ORM database client configured for Neon Serverless HTTP driver.
 * All schema tables are included for full type inference.
 *
 * The database URL is lazily resolved to allow Next.js builds
 * to succeed even when DATABASE_URL is not set (e.g., CI builds).
 */
function createDb(): NeonHttpDatabase<typeof schema> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL environment variable is not set. " +
        "Please add it to your .env.local file."
    );
  }
  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}

/** Lazy-initialized database client singleton. */
let _db: NeonHttpDatabase<typeof schema> | null = null;

export const db: NeonHttpDatabase<typeof schema> = new Proxy(
  {} as NeonHttpDatabase<typeof schema>,
  {
    get(_target, prop, receiver) {
      if (!_db) {
        _db = createDb();
      }
      return Reflect.get(_db, prop, receiver);
    },
  }
);
