import { Markup } from "telegraf";
import { translate } from "../../content/translations.js";
import { isAdmin } from "../../config/admin.js";
import { styledButton } from "../../utils/telegram.js";
import { AdminSettingsRepository } from "../../modules/admin/admin.settings.repository.js";

export async function mainKeyboard(telegramId, language = "en") {
  const communityLink = await AdminSettingsRepository.get("community_link");

  const keyboard = [
    [Markup.button.callback(translate(language, "escrow"), "ESCROW_PANEL")],
    [
      styledButton(translate(language, "deposit"), "DEPOSIT", "success"),
      styledButton(
        translate(language, "withdrawal"),
        "WITHDRAWAL_MENU",
        "danger",
      ),
    ],
    [Markup.button.callback(translate(language, "profile"), "PROFILE")],
    [Markup.button.callback(translate(language, "shop"), "SHOP")],

    [
      Markup.button.callback(
        translate(language, "howToUseButton"),
        "HOW_TO_USE",
      ),
      Markup.button.callback(translate(language, "faqButton"), "FAQ"),
    ],

    [
      Markup.button.url(
        translate(language, "community"),
        communityLink || "Your community link is not configured yet.",
      ),
      Markup.button.callback(translate(language, "support"), "SUPPORT"),
    ],
    [
      Markup.button.callback(
        translate(language, "languageButton"),
        "LANGUAGE_MENU",
      ),
    ],
  ];

  if (isAdmin(telegramId)) {
    keyboard.push([Markup.button.callback("🛠 Admin Panel", "ADMIN_PANEL")]);
  }

  return Markup.inlineKeyboard(keyboard);
}
