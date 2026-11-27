import { Markup } from "telegraf";

export function broadcastConfirmationKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback("✅ Send to All Users", "CONFIRM_BROADCAST")],
    [Markup.button.callback("❌ Cancel", "CANCEL_BROADCAST")],
  ]);
}

export function broadcastHistoryKeyboard(broadcasts) {
  return Markup.inlineKeyboard([
    ...broadcasts.map((broadcast, index) => [
      Markup.button.callback(
        `📢 Broadcast ${index + 1} - ${broadcast.successfulDeliveries} sent`,
        `VIEW_BROADCAST:${broadcast.id}`,
      ),
    ]),
    [Markup.button.callback("⬅️ Admin Panel", "ADMIN_PANEL")],
  ]);
}

export function broadcastDetailsKeyboard(broadcastId) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        "🗑 Delete Broadcast",
        `DELETE_BROADCAST:${broadcastId}`,
      ),
    ],
    [Markup.button.callback("⬅️ Broadcast History", "ADMIN_BROADCAST_HISTORY")],
  ]);
}

export function confirmDeleteBroadcastKeyboard(broadcastId) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        "🗑 Yes, Delete Messages",
        `CONFIRM_DELETE_BROADCAST:${broadcastId}`,
      ),
    ],
    [Markup.button.callback("❌ Cancel", `VIEW_BROADCAST:${broadcastId}`)],
  ]);
}
