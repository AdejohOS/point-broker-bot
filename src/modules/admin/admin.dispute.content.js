import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateEscrow } from "../escrow/escrow.translations.js";

export function adminDisputeContent(language = "en") {
  return `
<b>${translateEscrow(language, "disputeCenter")}</b>
━━━━━━━━━━━━━━
${translateEscrow(language, "manageDisputes")}
🟡 ${translateEscrow(language, "pendingDisputes")}

${translateEscrow(language, "reviewAwaitingDecision")}
✅ ${translateEscrow(language, "settledDisputes")}

${translateEscrow(language, "viewResolvedDisputes")}

━━━━━━━━━━━━━━
${translateEscrow(language, "selectCategory")}
`;
}

export function pendingDisputesContent(data, language = "en") {
  if (!data.escrows.length) {
    return `
<b>${translateEscrow(language, "pendingDisputes")}</b>
${translateEscrow(language, "noPendingDisputes")}

`;
  }
  const start = (data.page - 1) * data.limit + 1;
  const end = Math.min(data.page * data.limit, data.total);
  let text = `<b>${translateEscrow(language, "pendingDisputes")}</b>
${translateEscrow(language, "showing", { start, end, total: data.total })}
`;
  for (const escrow of data.escrows) {
    text += `
━━━━━━━━━━━━━━
<code> ${escrow.escrowNumber} </code>
💰 $${formatMoney(fromMinorUnits(escrow.amount))}
`;
  }
  return text;
}
