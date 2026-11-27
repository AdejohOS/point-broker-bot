import { Markup } from "telegraf";
import { translate } from "../../content/translations.js";
import { styledButton } from "../../utils/telegram.js";

export function backKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [styledButton(translate(language, "back"), "MAIN_MENU", "primary")],
  ]);
}
