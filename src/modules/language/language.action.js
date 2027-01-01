import { showLanguageMenu, selectLanguage } from "./language.controller.js";

export function registerLanguageCommand(bot) {
  bot.command("language", showLanguageMenu);

  // Opens the language menu when the user clicks the button
  bot.action("LANGUAGE_MENU", showLanguageMenu);

  // Handles language selection
  bot.action(/^LANG_SET:(en|fr|es|de|zh|hi|ru|ar)$/, selectLanguage);
}
