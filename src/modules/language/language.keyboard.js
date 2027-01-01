import { Markup } from "telegraf";

export function languageKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("🇬🇧 English", "LANG_SET:en"),
      Markup.button.callback("🇫🇷 Français", "LANG_SET:fr"),
    ],
    [
      Markup.button.callback("🇪🇸 Español", "LANG_SET:es"),
      Markup.button.callback("🇩🇪 Deutsch", "LANG_SET:de"),
    ],
    [
      Markup.button.callback("🇨🇳 中文", "LANG_SET:zh"),
      Markup.button.callback("🇮🇳 हिन्दी", "LANG_SET:hi"),
    ],
    [
      Markup.button.callback("🇷🇺 Русский", "LANG_SET:ru"),
      Markup.button.callback("🇸🇦 العربية", "LANG_SET:ar"),
    ],
  ]);
}
