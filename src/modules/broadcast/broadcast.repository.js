import { eq, desc } from "drizzle-orm";

import { db } from "../../database/db.js";
import { broadcasts } from "../../database/schema/broadcasts.js";
import { broadcastDeliveries } from "../../database/schema/broadcastDeliveries.js";

export class BroadcastRepository {
  // Create a new broadcast record
  static async createBroadcast(adminId, totalRecipients) {
    const [broadcast] = await db
      .insert(broadcasts)
      .values({
        adminId,
        totalRecipients,
        status: "sending",
      })
      .returning();

    return broadcast;
  }

  // Save successful message deliveries
  static async createDeliveries(deliveries) {
    if (!deliveries.length) return [];

    return db.insert(broadcastDeliveries).values(deliveries).returning();
  }

  // Update broadcast delivery statistics
  static async updateBroadcastStats(
    broadcastId,
    successfulDeliveries,
    failedDeliveries,
  ) {
    const [broadcast] = await db
      .update(broadcasts)
      .set({
        successfulDeliveries,
        failedDeliveries,
        status: "completed",
        completedAt: new Date(),
      })
      .where(eq(broadcasts.id, broadcastId))
      .returning();

    return broadcast;
  }

  // Retrieve recent broadcasts
  static async findRecentBroadcasts(limit = 10) {
    return db
      .select()
      .from(broadcasts)
      .orderBy(desc(broadcasts.createdAt))
      .limit(limit);
  }

  // Find a particular broadcast
  static async findBroadcastById(broadcastId) {
    const [broadcast] = await db
      .select()
      .from(broadcasts)
      .where(eq(broadcasts.id, broadcastId))
      .limit(1);

    return broadcast ?? null;
  }

  // Retrieve all successful deliveries for a broadcast
  static async findDeliveriesByBroadcastId(broadcastId) {
    return db
      .select()
      .from(broadcastDeliveries)
      .where(eq(broadcastDeliveries.broadcastId, broadcastId));
  }

  // Mark a delivery as deleted
  static async markDeliveryDeleted(deliveryId) {
    const [delivery] = await db
      .update(broadcastDeliveries)
      .set({
        status: "deleted",
        deletedAt: new Date(),
      })
      .where(eq(broadcastDeliveries.id, deliveryId))
      .returning();

    return delivery ?? null;
  }

  // Update broadcast deletion status
  static async updateBroadcastStatus(broadcastId, status) {
    const [broadcast] = await db
      .update(broadcasts)
      .set({ status })
      .where(eq(broadcasts.id, broadcastId))
      .returning();

    return broadcast ?? null;
  }

  static async markBroadcastDeleted(broadcastId) {
    const [broadcast] = await db
      .update(broadcasts)
      .set({ status: "deleted" })
      .where(eq(broadcasts.id, broadcastId))
      .returning();

    return broadcast ?? null;
  }
  static async deleteBroadcast(broadcastId) {
    return db
      .delete(broadcasts)
      .where(eq(broadcasts.id, broadcastId))
      .returning();
  }
}
