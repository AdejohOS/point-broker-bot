import { UserRepository } from "../user/user.repository.js";

import { translateHelp } from "./help.translations.js";

export function registerHelpActions(bot) {
  // HOW TO USE
  bot.action("HOW_TO_USE", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const user = await UserRepository.findByTelegramId(ctx.from.id);
      const language = user?.preferredLanguage || "en";

      const content = translateHelp(language, "howToUse");

      await ctx.editMessageText(content, {
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: translateHelp(language, "backToMainMenu"),
                callback_data: "MAIN_MENU",
              },
            ],
          ],
        },
      });
    } catch (error) {
      console.error("How to Use error:", error);
      await ctx.reply("Unable to open the guide. Please try again.");
    }
  });

  // FAQ
  bot.action("FAQ", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const user = await UserRepository.findByTelegramId(ctx.from.id);
      const language = user?.preferredLanguage || "en";

      const content = translateHelp(language, "faq");

      await ctx.editMessageText(content, {
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: translateHelp(language, "backToMainMenu"),
                callback_data: "MAIN_MENU",
              },
            ],
          ],
        },
      });
    } catch (error) {
      console.error("FAQ error:", error);
      await ctx.reply("Unable to open FAQ. Please try again.");
    }
  });
}
