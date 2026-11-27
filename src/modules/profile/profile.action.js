import { ProfileService } from "./profile.service.js";
import { profileMessage } from "./profile.content.js";
import { Markup } from "telegraf";
import { translate } from "./profile.translations.js";
import { styledButton } from "../../utils/telegram.js";

export function registerProfileAction(bot) {
  bot.action("PROFILE", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const profile = await ProfileService.getProfile(ctx.from);
      const message = profileMessage(profile);

      await ctx.editMessageText(message, {
        parse_mode: "HTML",
        reply_markup: Markup.inlineKeyboard([
          [styledButton("📜 Transaction History", "TRANSACTIONS", "primary")],
          [
            styledButton(
              translate(profile.language, "back"),
              "MAIN_MENU",
              "success",
            ),
          ],
        ]).reply_markup,
      });
    } catch (error) {
      console.error("Profile error:", error);

      await ctx.reply("Unable to load your profile. Please try again.");
    }
  });
}
