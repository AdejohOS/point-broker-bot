import { pgTable, text, timestamp, uuid, bigint } from "drizzle-orm/pg-core";

import { broadcasts } from "./broadcasts.js";

export const broadcastDeliveries = pgTable("broadcast_deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),

  broadcastId: uuid("broadcast_id")
    .references(() => broadcasts.id, {
      onDelete: "cascade",
    })
    .notNull(),

  telegramId: bigint("telegram_id", {
    mode: "number",
  }).notNull(),

  messageId: bigint("message_id", {
    mode: "number",
  }).notNull(),

  status: text("status").default("sent").notNull(),

  deletedAt: timestamp("deleted_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});
