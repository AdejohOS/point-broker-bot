import { translate } from "../../content/translations.js";
import { mainKeyboard } from "../../bot/keyboards/main.keyboard.js";
import { UserRepository } from "../user/user.repository.js";

export function registerNavigationAction(bot) {
  bot.action("MAIN_MENU", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const user = await UserRepository.findByTelegramId(ctx.from.id);

      const language = user?.preferredLanguage || "en";

      await ctx.editMessageText(
        translate(language, "welcome", {
          firstName: ctx.from.first_name,
        }),
        {
          parse_mode: "HTML",
          reply_markup: (await mainKeyboard(ctx.from.id, language))
            .reply_markup,
        },
      );
    } catch (error) {
      console.error("Main menu navigation error:", error);

      await ctx.reply("Unable to open the main menu. Please try again.");
    }
  });
}
