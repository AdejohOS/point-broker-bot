import { getEscrowState } from "./escrow.state.js";
import { escrowConfirmation } from "./escrow.content.js";
import { confirmEscrowKeyboard } from "./escrow.keyboard.js";
import { ESCROW_STATUS } from "../../utils/references.js";

export async function sendEscrowConfirmation(ctx) {
  const state = getEscrowState(ctx.from.id);
  const language = ctx.state.user?.preferredLanguage || "en";

  return ctx.reply(escrowConfirmation(state, language), {
    parse_mode: "HTML",
    reply_markup: confirmEscrowKeyboard(language).reply_markup,
  });
}

export function resolveEscrowStatuses(type) {
  switch (type) {
    case "pending":
      return [ESCROW_STATUS.PENDING];

    case "active":
      return [ESCROW_STATUS.ACCEPTED, ESCROW_STATUS.DELIVERED];

    case "completed":
      return [ESCROW_STATUS.COMPLETED];

    case "rejected":
      return [ESCROW_STATUS.REJECTED];

    case "disputed":
      return [ESCROW_STATUS.DISPUTED];

    default:
      return [];
  }
}
