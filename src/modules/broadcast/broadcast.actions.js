import { UserRepository } from "../user/user.repository.js";
import {
  setBroadcastState,
  getBroadcastState,
  clearBroadcastState,
} from "./broadcast.state.js";
import { BroadcastRepository } from "./broadcast.repository.js";
import { broadcastConfirmationKeyboard } from "./broadcast.keyboard.js";
import {
  broadcastHistoryKeyboard,
  broadcastDetailsKeyboard,
  confirmDeleteBroadcastKeyboard,
} from "./broadcast.keyboard.js";

async function isAdmin(ctx) {
  const user = await UserRepository.findByTelegramId(ctx.from.id);
  return user?.role === "admin";
}

export function registerBroadcastActions(bot) {
  bot.action("ADMIN_BROADCAST", async (ctx) => {
    await ctx.answerCbQuery();

    if (!(await isAdmin(ctx))) {
      return ctx.reply("🚫 Unauthorized access.");
    }

    setBroadcastState(ctx.from.id, {
      step: "WAITING_FOR_MESSAGE",
    });

    await ctx.reply(
      "📢 <b>Broadcast Message</b>\n\n" +
        "Send the message you want to broadcast to all registered users.\n\n" +
        "You can send text, photos, videos, documents, audio and other supported Telegram messages.\n\n" +
        "Your message will be shown for review before sending.",
      { parse_mode: "HTML" },
    );
  });

  bot.action("CANCEL_BROADCAST", async (ctx) => {
    await ctx.answerCbQuery();

    if (!(await isAdmin(ctx))) {
      return ctx.reply("🚫 Unauthorized access.");
    }

    clearBroadcastState(ctx.from.id);

    await ctx.editMessageText("❌ Broadcast cancelled successfully.");
  });

  //new
  bot.action("CONFIRM_BROADCAST", async (ctx) => {
    await ctx.answerCbQuery();

    const admin = await UserRepository.findByTelegramId(ctx.from.id);

    if (admin?.role !== "admin") {
      return ctx.reply("🚫 Unauthorized access.");
    }

    const state = getBroadcastState(ctx.from.id);

    if (!state || state.step !== "CONFIRMING") {
      return ctx.reply("❌ No pending broadcast was found.");
    }

    const { chatId, messageId } = state;

    clearBroadcastState(ctx.from.id);

    try {
      const users = await UserRepository.findAllTelegramIds();

      const telegramIds = [
        ...new Set(
          users
            .map((user) => user.telegramId)
            .filter((id) => id !== null && id !== undefined),
        ),
      ];

      const broadcast = await BroadcastRepository.createBroadcast(
        admin.id,
        telegramIds.length,
      );

      await ctx.editMessageText(
        "⏳ <b>Broadcast started...</b>\n\nPlease wait while messages are being delivered.",
        { parse_mode: "HTML" },
      );

      let sent = 0;
      let failed = 0;

      for (const telegramId of telegramIds) {
        try {
          const result = await ctx.telegram.copyMessage(
            telegramId,
            chatId,
            messageId,
          );

          await BroadcastRepository.createDeliveries([
            {
              broadcastId: broadcast.id,
              telegramId,
              messageId: result.message_id,
              status: "sent",
            },
          ]);

          sent++;
        } catch (error) {
          failed++;

          console.error(
            `Broadcast delivery failed for ${telegramId}:`,
            error.message,
          );
        }

        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      await BroadcastRepository.updateBroadcastStats(
        broadcast.id,
        sent,
        failed,
      );

      await ctx.reply(
        "✅ <b>Broadcast Completed</b>\n\n" +
          `🆔 Broadcast ID: <code>${broadcast.id}</code>\n` +
          `👥 Total recipients: ${telegramIds.length}\n` +
          `✅ Successfully sent: ${sent}\n` +
          `❌ Failed: ${failed}`,
        { parse_mode: "HTML" },
      );
    } catch (error) {
      console.error("Broadcast error:", error);

      await ctx.reply("❌ An error occurred while processing the broadcast.");
    }
  });
  // Broadcast history
  bot.action("ADMIN_BROADCAST_HISTORY", async (ctx) => {
    await ctx.answerCbQuery();

    const admin = await UserRepository.findByTelegramId(ctx.from.id);

    if (admin?.role !== "admin") {
      return ctx.reply("🚫 Unauthorized access.");
    }

    const history = await BroadcastRepository.findRecentBroadcasts();

    if (!history.length) {
      return ctx.editMessageText("📭 No broadcast history found.");
    }

    await ctx.editMessageText(
      "📢 <b>Broadcast History</b>\n\nSelect a broadcast to manage:",
      {
        parse_mode: "HTML",
        ...broadcastHistoryKeyboard(history),
      },
    );
  });

  // View broadcast details
  bot.action(/^VIEW_BROADCAST:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const admin = await UserRepository.findByTelegramId(ctx.from.id);

    if (admin?.role !== "admin") {
      return ctx.reply("🚫 Unauthorized access.");
    }

    const broadcastId = ctx.match[1];

    const broadcast = await BroadcastRepository.findBroadcastById(broadcastId);

    if (!broadcast) {
      return ctx.reply("❌ Broadcast not found.");
    }

    await ctx.editMessageText(
      "📢 <b>Broadcast Details</b>\n\n" +
        `🆔 ID: <code>${broadcast.id}</code>\n` +
        `👥 Recipients: ${broadcast.totalRecipients}\n` +
        `✅ Delivered: ${broadcast.successfulDeliveries}\n` +
        `❌ Failed: ${broadcast.failedDeliveries}\n` +
        `📌 Status: ${broadcast.status}\n` +
        `📅 Created: ${broadcast.createdAt.toLocaleString()}`,
      {
        parse_mode: "HTML",
        ...broadcastDetailsKeyboard(broadcast.id),
      },
    );
  });

  // Ask for deletion confirmation
  bot.action(/^DELETE_BROADCAST:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const admin = await UserRepository.findByTelegramId(ctx.from.id);

    if (admin?.role !== "admin") {
      return ctx.reply("🚫 Unauthorized access.");
    }

    const broadcastId = ctx.match[1];

    const broadcast = await BroadcastRepository.findBroadcastById(broadcastId);

    if (!broadcast) {
      return ctx.reply("❌ Broadcast not found.");
    }

    await ctx.editMessageText(
      "⚠️ <b>Confirm Broadcast Deletion</b>\n\n" +
        `You are about to delete ${broadcast.successfulDeliveries} delivered messages from recipients' chats.\n\n` +
        "This action cannot be undone.",
      {
        parse_mode: "HTML",
        ...confirmDeleteBroadcastKeyboard(broadcastId),
      },
    );
  });

  // Confirm deletion
  bot.action(/^CONFIRM_DELETE_BROADCAST:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const admin = await UserRepository.findByTelegramId(ctx.from.id);

    if (admin?.role !== "admin") {
      return ctx.reply("🚫 Unauthorized access.");
    }

    const broadcastId = ctx.match[1];

    const broadcast = await BroadcastRepository.findBroadcastById(broadcastId);

    if (!broadcast) {
      return ctx.reply("❌ Broadcast not found.");
    }

    if (broadcast.status === "deleted") {
      return ctx.reply("This broadcast has already been deleted.");
    }

    const deliveries =
      await BroadcastRepository.findDeliveriesByBroadcastId(broadcastId);

    await ctx.editMessageText("⏳ <b>Deleting broadcast messages...</b>", {
      parse_mode: "HTML",
    });

    let deleted = 0;
    let failed = 0;

    for (const delivery of deliveries) {
      if (delivery.status === "deleted") {
        continue;
      }

      try {
        await ctx.telegram.deleteMessage(
          delivery.telegramId,
          delivery.messageId,
        );

        await BroadcastRepository.markDeliveryDeleted(delivery.id);

        deleted++;
      } catch (error) {
        failed++;

        console.error(
          `Unable to delete broadcast message for ${delivery.telegramId}:`,
          error.message,
        );
      }

      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    const remaining =
      await BroadcastRepository.findDeliveriesByBroadcastId(broadcastId);

    const pending = remaining.filter(
      (delivery) => delivery.status !== "deleted",
    ).length;

    if (pending === 0) {
      await BroadcastRepository.deleteBroadcast(broadcastId);
    }

    await ctx.reply(
      "🗑 <b>Broadcast Deletion Completed</b>\n\n" +
        `✅ Successfully deleted: ${deleted}\n` +
        `❌ Failed: ${failed}\n` +
        `📌 Remaining messages: ${pending}`,
      { parse_mode: "HTML" },
    );
  });
}
