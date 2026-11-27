import { formatMoney, fromMinorUnits } from "../../utils/money.js";
export function withdrawalListContent(title, withdrawals, page, totalPages) {
  let text = `<b>${title}</b>\n\n`;

  if (!withdrawals.length) {
    return text + "No withdrawals found.";
  }

  text += `Page ${page} of ${totalPages}\n\n`;

  withdrawals.forEach((w, index) => {
    text += `${index + 1}. <code>${w.reference}</code>\n`;
    text += `💰 $${formatMoney(fromMinorUnits(w.amount))}\n`;
    text += `🌐 ${w.network}\n\n`;
  });

  return text;
}

export function adminWithdrawalDetailsContent(withdrawal) {
  return `<b>💸 Withdrawal Details</b>

━━━━━━━━━━━━━━
<b>Reference</b>
<code>${withdrawal.reference}</code>

<b>User</b>
@${withdrawal.username || "N/A"}
${withdrawal.firstName}

<b>Amount</b>
💰 $${formatMoney(fromMinorUnits(withdrawal.amount))}

<b>Network</b>
${withdrawal.network}

<b>Wallet Address</b>
<pre>${withdrawal.address}</pre>

<b>Status</b>
${withdrawal.status.toUpperCase()}
`;
}
