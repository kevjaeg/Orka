import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uuid,
  jsonb,
} from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * Bots table -- each user can create chatbots with custom configuration.
 */
export const bots = pgTable("bots", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  systemPrompt: text("system_prompt").default(""),
  welcomeMessage: text("welcome_message").default(
    "Hallo! Wie kann ich Ihnen helfen?"
  ),
  model: text("model").notNull().default("mistral-small-latest"),
  temperature: integer("temperature").notNull().default(7),
  widgetColor: text("widget_color").default("#000000"),
  widgetPosition: text("widget_position", {
    enum: ["bottom-right", "bottom-left"],
  })
    .notNull()
    .default("bottom-right"),
  showBranding: boolean("show_branding").notNull().default(true),
  isActive: boolean("is_active").notNull().default(true),
  conversationRetentionDays: integer("conversation_retention_days")
    .notNull()
    .default(90),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
