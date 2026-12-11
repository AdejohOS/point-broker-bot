import { Markup } from "telegraf";

export function supportKeyboard(supportLink, channelLink) {
  return Markup.inlineKeyboard([
    [Markup.button.url("💬 Contact Support", supportLink)],

    [
      Markup.button.url(
        "🚆 Join Our Channel",
        channelLink || "https://t.me/pointbrokerchanel",
      ),
    ],

    [Markup.button.callback("🏠 Back to Main Menu", "MAIN_MENU")],
  ]);
}
