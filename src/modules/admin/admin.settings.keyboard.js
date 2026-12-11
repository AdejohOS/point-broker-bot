import { Markup } from "telegraf";

export function adminSupportSettingsKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        "✏️ Edit Support Username",
        "ADMIN_EDIT_SUPPORT_USERNAME",
      ),
    ],
    [
      Markup.button.callback(
        "👥 Update Community Link",
        "ADMIN_EDIT_COMMUNITY_LINK",
      ),
    ],
    [
      Markup.button.callback(
        "📢 Update Channel Link",
        "ADMIN_EDIT_CHANNEL_LINK",
      ),
    ],
    [Markup.button.callback("⬅ Back to Admin", "ADMIN_PANEL")],
  ]);
}
