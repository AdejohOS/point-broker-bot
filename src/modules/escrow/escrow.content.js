import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { ESCROW_STATUS } from "../../utils/references.js";
import { translateEscrow } from "./escrow.translations.js";

const dateLocales = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  zh: "zh-CN",
  hi: "hi-IN",
  ru: "ru-RU",
  ar: "ar",
};

function statusLabel(status, language) {
  const keys = {
    [ESCROW_STATUS.PENDING]: "pending",
    [ESCROW_STATUS.ACCEPTED]: "active",
    [ESCROW_STATUS.DELIVERED]: "itemDelivered",
    [ESCROW_STATUS.COMPLETED]: "completed",
    [ESCROW_STATUS.REJECTED]: "rejected",
    [ESCROW_STATUS.CANCELLED]: "cancelled",
    [ESCROW_STATUS.DISPUTED]: "disputed",
  };

  return translateEscrow(language, keys[status] || "status");
}

export function escrowConfirmation(state, language = "en") {
  return `
<b>${translateEscrow(language, "confirmTitle")}</b>

<b>${translateEscrow(language, "seller")}</b>: ${state.seller.username ? `@${state.seller.username}` : state.seller.firstName}
<b>${translateEscrow(language, "amount")}</b>: <b>$${formatMoney(fromMinorUnits(state.amount))}</b>
<b>${translateEscrow(language, "title")}</b>: ${state.title}

<b>${translateEscrow(language, "description")}</b>
<blockquote>${state.description}</blockquote>

━━━━━━━━━━━━━━
${translateEscrow(language, "confirmPrompt")}
`;
}

export function pendingEscrowsContent(escrows, currentUserId, language = "en") {
  if (!escrows.length) {
    return `
<b>${translateEscrow(language, "pendingRequests")}</b>
${translateEscrow(language, "noPending")}
`;
  }
  let text = `<b>${translateEscrow(language, "pendingRequests")} (${escrows.length})</b>\n\n`;
  escrows.forEach((escrow) => {
    const isBuyer = escrow.buyerId === currentUserId;
    text += `
━━━━━━━━━━━━━━
📦 <b>${escrow.title}</b>
<code>${escrow.escrowNumber}</code>

${isBuyer ? `🛍 <b>${translateEscrow(language, "seller")}:</b>` : `👤 <b>${translateEscrow(language, "buyer")}:</b>`} @${isBuyer ? escrow.sellerUsername : escrow.buyerUsername}
💰 <b>${translateEscrow(language, "amount")}:</b> $${formatMoney(fromMinorUnits(escrow.amount))}
📌 <b>${translateEscrow(language, "status")}:</b> ${statusLabel(escrow.status, language)}
`;
  });

  return text;
}

export function escrowDetailsContent(escrow, language = "en") {
  return `
<b>${translateEscrow(language, "escrowDetails")}</b>
━━━━━━━━━━━━━━━━━━
<b>${translateEscrow(language, "escrowNumber")}:</b> <code>${escrow.escrowNumber}</code>
<b>${translateEscrow(language, "status")}:</b> ${statusLabel(escrow.status, language)}

<b>${translateEscrow(language, "buyer")}:</b> @${escrow.buyerUsername}
<b>${translateEscrow(language, "seller")}:</b> @${escrow.sellerUsername}

<b>${translateEscrow(language, "amount")}:</b> <b>$${formatMoney(fromMinorUnits(escrow.amount))}</b>
<b>${translateEscrow(language, "title")}:</b> ${escrow.title}

<b>${translateEscrow(language, "description")}:</b>
<blockquote>${escrow.description}</blockquote>

<b>${translateEscrow(language, "created")}:</b> ${new Date(escrow.createdAt).toLocaleString(dateLocales[language] || dateLocales.en)}
`;
}

export function escrowListContent(
  status,
  escrows,
  page,
  total,
  limit,
  language = "en",
) {
  const titleKeys = {
    pending: "pendingRequests",
    active: "activeEscrows",
    cancelled: "cancelledEscrows",
    completed: "completedEscrows",
    rejected: "rejectedEscrows",
    disputed: "disputedEscrows",
  };
  const title = translateEscrow(language, titleKeys[status] || "escrowHistory");

  if (!escrows.length) {
    return `<b>${title}</b>

${translateEscrow(language, "noEscrows")}`;
  }

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  let text = `<b>${title}</b>

${translateEscrow(language, "showing", { start, end, total })}

`;

  for (const escrow of escrows) {
    text += `━━━━━━━━━━━━━━
<code>${escrow.escrowNumber}</code>
📦 ${escrow.title}
💰 $${formatMoney(fromMinorUnits(escrow.amount))}
${statusLabel(escrow.status, language)}

`;
  }

  return text;
}

export function escrowHistoryContent(summary, language = "en") {
  return `

<b>${translateEscrow(language, "history")}</b>
━━━━━━━━━━━━━━
${translateEscrow(language, "pending")} <b>${summary.pending}</b>
${translateEscrow(language, "cancelled")} <b>${summary.cancelled}</b>
${translateEscrow(language, "active")} <b>${summary.active}</b>
${translateEscrow(language, "completed")} <b>${summary.completed}</b>
${translateEscrow(language, "rejected")} <b>${summary.rejected}</b>
${translateEscrow(language, "disputed")} <b>${summary.disputed}</b>
━━━━━━━━━━━━━━
${translateEscrow(language, "selectCategory")}
`;
}
