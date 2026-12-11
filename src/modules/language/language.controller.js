import { UserService } from "../user/user.service.js";
import { languageKeyboard } from "./language.keyboard.js";
import { translate } from "../../content/translations.js";
import { mainKeyboard } from "../../bot/keyboards/main.keyboard.js";
import { welcomeMessage } from "../../content/welcome.js";

export async function showLanguageMenu(ctx) {
  const language = ctx.state.user?.preferredLanguage || "en";

  await ctx.reply(translate(language, "chooseLanguage"), {
    ...languageKeyboard(),
  });
}

export async function selectLanguage(ctx) {
  const language = ctx.match[1];

  try {
    const user = await UserService.setPreferredLanguage(ctx.from.id, language);

    const selectedLanguage = user.preferredLanguage;

    await ctx.answerCbQuery();

    await ctx.editMessageText(translate(selectedLanguage, "languageUpdated"));

    await ctx.reply(welcomeMessage(ctx.from.first_name, selectedLanguage), {
      parse_mode: "HTML",
      ...(await mainKeyboard(ctx.from.id, selectedLanguage)),
    });
  } catch (error) {
    console.error("Language update failed:", error);

    await ctx.answerCbQuery("Unable to update language. Please try again.", {
      show_alert: true,
    });
  }
}
