import { UserRepository } from "../user/user.repository.js";
import {
  getBroadcastState,
  setBroadcastState,
  clearBroadcastState,
} from "./broadcast.state.js";
import { broadcastConfirmationKeyboard } from "./broadcast.keyboard.js";

export function registerBroadcastHandler(bot) {
  bot.on("message", async (ctx, next) => {
    const state = getBroadcastState(ctx.from.id);

    // Let other bot handlers process messages normally.
    if (!state || state.step !== "WAITING_FOR_MESSAGE") {
      return next();
    }

    const user = await UserRepository.findByTelegramId(ctx.from.id);

    if (user?.role !== "admin") {
      clearBroadcastState(ctx.from.id);
      return ctx.reply("🚫 Unauthorized access.");
    }

    // Avoid accepting service messages as broadcast content.
    const message = ctx.message;

    if (
      message.new_chat_members ||
      message.left_chat_member ||
      message.new_chat_title ||
      message.pinned_message
    ) {
      return ctx.reply("Please send a valid message to broadcast.");
    }

    setBroadcastState(ctx.from.id, {
      step: "CONFIRMING",
      chatId: ctx.chat.id,
      messageId: message.message_id,
    });

    await ctx.reply(
      "📢 <b>Broadcast Preview</b>\n\n" +
        "Your message is ready to be sent to all registered users.\n\n" +
        "Review the message above and choose an option below.",
      {
        parse_mode: "HTML",
        ...broadcastConfirmationKeyboard(),
      },
    );
  });
}
