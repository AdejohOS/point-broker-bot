import { and, eq, inArray } from "drizzle-orm";
import { db } from "../../database/db.js";
import { addressPool, users, wallets } from "../../database/schema/index.js";

export class AdminLookupRepository {
  static async getUserProfile(userId) {
    const [profile] = await db
      .select({
        id: users.id,
        telegramId: users.telegramId,
        firstName: users.firstName,
        username: users.username,
        role: users.role,
        status: users.status,
        createdAt: users.createdAt,

        availableBalance: wallets.availableBalance,
        lockedBalance: wallets.lockedBalance,
      })
      .from(users)
      .leftJoin(wallets, eq(users.id, wallets.userId))
      .where(eq(users.id, userId));

    if (!profile) {
      return null;
    }

    const assignedAddresses = await db
      .select({
        network: addressPool.network,
        address: addressPool.address,
      })
      .from(addressPool)
      .where(
        and(
          eq(addressPool.assignedUserId, userId),
          eq(addressPool.status, "active"),
          inArray(addressPool.network, ["BTC", "TRC20"]),
        ),
      );

    return {
      ...profile,
      btcAddress:
        assignedAddresses.find(({ network }) => network === "BTC")?.address ??
        null,
      usdtAddress:
        assignedAddresses.find(({ network }) => network === "TRC20")?.address ??
        null,
    };
  }
}
