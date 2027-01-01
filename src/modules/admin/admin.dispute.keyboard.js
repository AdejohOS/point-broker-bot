import { Markup } from "telegraf";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateEscrow } from "../escrow/escrow.translations.js";

export function adminDisputeKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "pendingDisputes"),
        "ADMIN_PENDING_DISPUTES:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "settledDisputes"),
        "ADMIN_SETTLED_DISPUTES:1",
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "adminPanel"),
        "ADMIN_PANEL",
      ),
    ],
  ]);
}

export function pendingDisputesKeyboard(
  escrows,
  page,
  totalPages,
  language = "en",
) {
  const buttons = [];

  for (const escrow of escrows) {
    buttons.push([
      Markup.button.callback(
        `${escrow.escrowNumber}

• $${formatMoney(fromMinorUnits(escrow.amount))}`,

        `VIEW_ESCROW:${escrow.id}`,
      ),
    ]);
  }

  const nav = [];

  if (page > 1) {
    nav.push(
      Markup.button.callback(
        translateEscrow(language, "previous"),

        `ADMIN_PENDING_DISPUTES:${page - 1}`,
      ),
    );
  }

  if (page < totalPages) {
    nav.push(
      Markup.button.callback(
        translateEscrow(language, "next"),

        `ADMIN_PENDING_DISPUTES:${page + 1}`,
      ),
    );
  }

  if (nav.length) {
    buttons.push(nav);
  }

  buttons.push([
    Markup.button.callback(
      translateEscrow(language, "disputeCenter"),

      "ADMIN_DISPUTES",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function adminEscrowKeyboard(escrow, language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateEscrow(language, "releaseToSeller"),
        `ADMIN_RELEASE_ESCROW:${escrow.id}`,
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "refundBuyer"),
        `ADMIN_REFUND_ESCROW:${escrow.id}`,
      ),
    ],

    [
      Markup.button.callback(
        translateEscrow(language, "pendingDisputes"),
        "ADMIN_PENDING_DISPUTES:1",
      ),
    ],
  ]);
}
