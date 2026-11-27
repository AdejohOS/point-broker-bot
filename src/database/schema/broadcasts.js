import { pgTable, text, timestamp, uuid, integer } from "drizzle-orm/pg-core";

import { users } from "./users.js";

export const broadcasts = pgTable("broadcasts", {
  id: uuid("id").defaultRandom().primaryKey(),

  adminId: uuid("admin_id").references(() => users.id),

  status: text("status").default("completed").notNull(),

  totalRecipients: integer("total_recipients").default(0).notNull(),

  successfulDeliveries: integer("successful_deliveries").default(0).notNull(),

  failedDeliveries: integer("failed_deliveries").default(0).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),

  completedAt: timestamp("completed_at"),
});
