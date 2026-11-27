import { Markup } from "telegraf";
import { CREDIT_SOURCES } from "../../utils/references.js";
import { styledButton } from "../../utils/telegram.js";

export function adminKeyboard() {
  return Markup.inlineKeyboard([
    [
      styledButton("💳 Credit Wallet", "ADMIN_CREDIT", "success"),
      styledButton("💰 Debit Wallet", "ADMIN_DEBIT", "danger"),
    ],
    [
      Markup.button.callback("💸 Withdrawals", "ADMIN_WITHDRAWALS"),
      Markup.button.callback("⏳ Disputes", "ADMIN_DISPUTES"),
    ],
    [Markup.button.callback("📦 Shop Manager", "ADMIN_PRODUCTS")],

    [
      Markup.button.callback("🏦 Address Pool", "ADDRESS_POOL"),
      Markup.button.callback("👥 User Lookup", "USER_LOOKUP"),
    ],
    [
      Markup.button.callback("📊 Statistics", "ADMIN_STATS"),
      Markup.button.callback("⚙️ Support Settings", "ADMIN_SUPPORT_SETTINGS"),
    ],
    [Markup.button.callback("📢 Broadcast Message", "ADMIN_BROADCAST")],

    [Markup.button.callback("📜 Broadcast History", "ADMIN_BROADCAST_HISTORY")],
    [Markup.button.callback("⬅️ Back to Main Menu", "MAIN_MENU")],
  ]);
}
export function searchUserKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("👤 Username", "SEARCH_USERNAME")],

    [Markup.button.callback("🏦 Deposit Address", "SEARCH_ADDRESS")],

    [Markup.button.callback("⬅️ Back", "ADMIN_PANEL")],
  ]);
}

export function networkKeyboard() {
  return Markup.inlineKeyboard(
    CREDIT_SOURCES.map((network) =>
      Markup.button.callback(network.label, `NETWORK_SOURCE:${network.value}`),
    ),
    { columns: 2 },
  );
}
export function skipKeyboard(callback) {
  return Markup.inlineKeyboard([[Markup.button.callback("⏭ Skip", callback)]]);
}
export function confirmWalletActionKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("✅ Confirm", "CONFIRM_WALLET_ACTION")],
    [Markup.button.callback("❌ Cancel", "CANCEL_WALLET_ACTION")],
  ]);
}

export function adminStatisticsKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("⬅ Admin Panel", "ADMIN_PANEL")],
  ]);
}
