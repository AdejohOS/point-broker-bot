import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { escapeHtml } from "../../utils/telegram.js";

export function walletConfirmation(state) {
  const isDebit = state.action === "debit";

  return `
<b>${isDebit ? "💸 Confirm Wallet Debit" : "💰 Confirm Wallet Credit"}</b>
━━━━━━━━━━━━━━

<b>User:</b> ${state.user.firstName}
@${state.user.username ?? "No Username"}

<b>Amount:</b> $${formatMoney(fromMinorUnits(state.amount))}
${!isDebit ? `\n<b>Deposit Source:</b> ${state.network}` : ""}
${isDebit ? `\n<b>Reason:</b> ${escapeHtml(state.notes)}` : ""}

Are you sure you want to ${isDebit ? "debit" : "credit"} this wallet?`;
}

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
<b>Reference:</b> <code>${withdrawal.reference}</code>
<b>User:</b> @${withdrawal.username || "N/A"} 
${withdrawal.firstName}

<b>💰 Amount</b> $${formatMoney(withdrawal.amount)}

<b>Network:</b> ${withdrawal.network}
<b>Wallet Address:</b>
<code>${withdrawal.address}</code>

<b>Status:</b> ${withdrawal.status.toUpperCase()}
━━━━━━━━━━━━━━`;
}

export function statisticsContent(stats) {
  return `📊 <b>Platform Statistics</b>
━━━━━━━━━━━━━━━━━━
👥 <b>Users</b>
Total Users: ${stats.totalUsers}

₿ <b>Bitcoin Addresses</b>
Total: ${stats.btcTotal}
Assigned: ${stats.btcAssigned}
Available: ${stats.btcAvailable}

💵 <b>TRC20 Addresses</b>
Total: ${stats.trcTotal}
Assigned: ${stats.trcAssigned}
Available: ${stats.trcAvailable}

👛 <b>Wallets</b>
Available Balance: $${formatMoney(fromMinorUnits(stats.totalWallet))}
Locked Balance: ${formatMoney(fromMinorUnits(stats.totalLocked))} 

🤝 Escrows: ${stats.totalEscrows}
🛒 Orders: ${stats.totalOrders}
💸 Withdrawals: ${stats.totalWithdrawals}
📦 Products: ${stats.totalProducts}`;
}
