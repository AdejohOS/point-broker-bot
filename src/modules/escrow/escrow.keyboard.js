import { Markup } from "telegraf";
import { ESCROW_STATUS } from "../../utils/references.js";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateEscrow } from "./escrow.translations.js";

export function escrowKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "createEscrow"),
        "CREATE_ESCROW",
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "searchUser"),
        "SEARCH_ESCROW_USER",
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "pendingRequests"),
        "ESCROW_LIST:pending:1",
      ),
      Markup.button.callback(
        translateEscrow(language, "activeEscrows"),
        "ESCROW_ACTIVE:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "cancelledEscrows"),
        "ESCROW_LIST:cancelled:1",
      ),
      Markup.button.callback(
        translateEscrow(language, "completed"),
        "ESCROW_LIST:completed:1",
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "rejectedEscrows"),
        "ESCROW_LIST:rejected:1",
      ),
      Markup.button.callback(
        translateEscrow(language, "disputedEscrows"),
        "ESCROW_LIST:disputed:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "escrowHistory"),
        "ESCROW_HISTORY",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "backToMainMenu"),
        "MAIN_MENU",
      ),
    ],
  ]);
}

export function escrowUserResultKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "createWithUser"),
        "SELECT_ESCROW_SELLER",
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "cancel"),
        "CANCEL_ESCROW_SEARCH",
      ),
    ],
  ]);
}

export function escrowUserNotFoundKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "searchAgain"),
        "SEARCH_ESCROW_USER",
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "backToMainMenu"),
        "MAIN_MENU",
      ),
    ],
  ]);
}

export function confirmEscrowKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "createEscrow"),
        "CONFIRM_ESCROW",
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "cancel"),
        "CANCEL_ESCROW",
      ),
    ],
  ]);
}

export function sellerEscrowKeyboard(escrowId, language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "accept"),
        `ACCEPT_ESCROW:${escrowId}`,
      ),
    ],
    [
      Markup.button.callback(
        translateEscrow(language, "reject"),
        `REJECT_ESCROW:${escrowId}`,
      ),
    ],
  ]);
}

export function escrowListKeyboard(
  status,
  page,
  totalPages,
  escrows,
  language = "en",
) {
  const buttons = [];

  for (const escrow of escrows) {
    buttons.push([
      Markup.button.callback(
        `${escrow.escrowNumber} • $${formatMoney(fromMinorUnits(escrow.amount))}`,
        `VIEW_ESCROW:${escrow.id}`,
      ),
    ]);
  }

  const nav = [];

  if (page > 1) {
    nav.push(
      Markup.button.callback(
        translateEscrow(language, "previous"),
        `ESCROW_LIST:${status}:${page - 1}`,
      ),
    );
  }

  if (page < totalPages) {
    nav.push(
      Markup.button.callback(
        translateEscrow(language, "next"),
        `ESCROW_LIST:${status}:${page + 1}`,
      ),
    );
  }

  if (nav.length) {
    buttons.push(nav);
  }

  buttons.push([
    Markup.button.callback(
      translateEscrow(language, "escrowMenu"),
      "ESCROW_PANEL",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function pendingEscrowsKeyboard(escrows, language = "en") {
  return Markup.inlineKeyboard([
    ...escrows.map((escrow) => [
      Markup.button.callback(
        `${escrow.escrowNumber} • $${formatMoney(fromMinorUnits(escrow.amount))}`,
        `VIEW_ESCROW:${escrow.id}`,
      ),
    ]),
    [
      Markup.button.callback(
        translateEscrow(language, "escrowMenu"),
        "ESCROW_PANEL",
      ),
    ],
  ]);
}

export function escrowDetailsKeyboard(escrow, currentUserId, language = "en") {
  const buttons = [];

  // Seller accepts/rejects
  if (
    escrow.status === ESCROW_STATUS.PENDING &&
    escrow.sellerTelegramId === currentUserId
  ) {
    buttons.push([
      Markup.button.callback(
        translateEscrow(language, "accept"),
        `ACCEPT_ESCROW:${escrow.id}`,
      ),
      Markup.button.callback(
        translateEscrow(language, "reject"),
        `REJECT_ESCROW:${escrow.id}`,
      ),
    ]);
  }

  // Buyer can cancel before seller accepts
  if (
    escrow.status === ESCROW_STATUS.PENDING &&
    escrow.buyerTelegramId === currentUserId
  ) {
    buttons.push([
      Markup.button.callback(
        translateEscrow(language, "cancelEscrow"),
        `CANCEL_PENDING_ESCROW:${escrow.id}`,
      ),
    ]);
  }

  // Seller marks delivered
  if (
    escrow.status === ESCROW_STATUS.ACCEPTED &&
    escrow.sellerTelegramId === currentUserId
  ) {
    buttons.push([
      Markup.button.callback(
        translateEscrow(language, "markDelivered"),
        `DELIVER_ESCROW:${escrow.id}`,
      ),
    ]);
  }

  //// Buyer can dispute once seller has accepted
  if (
    (escrow.status === ESCROW_STATUS.ACCEPTED ||
      escrow.status === ESCROW_STATUS.DELIVERED) &&
    escrow.buyerTelegramId === currentUserId
  ) {
    if (escrow.status === ESCROW_STATUS.DELIVERED) {
      buttons.push([
        Markup.button.callback(
          translateEscrow(language, "releasePayment"),
          `RELEASE_ESCROW:${escrow.id}`,
        ),
      ]);
    }

    buttons.push([
      Markup.button.callback(
        translateEscrow(language, "openDispute"),
        `DISPUTE_ESCROW:${escrow.id}`,
      ),
    ]);
  }

  buttons.push([
    Markup.button.callback(translateEscrow(language, "back"), "ESCROW_PENDING"),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function viewEscrowKeyboard(escrowId, language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "viewEscrow"),
        `VIEW_ESCROW:${escrowId}`,
      ),
    ],
  ]);
}

export function escrowHistoryKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "pending"),
        "ESCROW_LIST:pending:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "cancelled"),
        "ESCROW_LIST:cancelled:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "active"),
        "ESCROW_ACTIVE:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "completed"),
        "ESCROW_LIST:completed:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "rejected"),
        "ESCROW_LIST:rejected:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "disputed"),
        "ESCROW_LIST:disputed:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "escrowMenu"),
        "ESCROW_PANEL",
      ),
    ],
  ]);
}

export function escrowRatingKeyboard(escrowId) {
  return Markup.inlineKeyboard([
    [1, 2, 3, 4, 5].map((rating) =>
      Markup.button.callback(
        "⭐".repeat(rating),
        `SUBMIT_ESCROW_RATING:${escrowId}:${rating}`,
      ),
    ),
  ]);
}

export function rateEscrowButton(escrowId, label = "⭐ Rate User") {
  return Markup.button.callback(label, `RATE_ESCROW:${escrowId}`);
}
