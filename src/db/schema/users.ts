import {
  pgTable,
  text,
  timestamp,
  integer,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Users table -- stores application-specific user data.
 * Better Auth manages its own `user` table for authentication;
 * this table extends it with Orka-specific fields.
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  authUserId: text("auth_user_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
  plan: text("plan", { enum: ["free", "pro", "business"] })
    .notNull()
    .default("free"),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  messageLimit: integer("message_limit").notNull().default(100),
  messageCountThisMonth: integer("message_count_this_month")
    .notNull()
    .default(0),
  botLimit: integer("bot_limit").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
