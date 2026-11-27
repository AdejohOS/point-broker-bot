import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateWithdrawal } from "./withdrawal.translations.js";

function maskAddress(address) {
  if (!address || address.length < 12) {
    return address;
  }

  return `${address.slice(0, 6)}...${address.slice(-6)}`;
}

export function withdrawalConfirmationContent(state, language = "en") {
  const amount = `$${formatMoney(fromMinorUnits(state.amount))}`;

  return `
<b>${translateWithdrawal(language, "confirmTitle")}</b>
━━━━━━━━━━━━━━

<b>${translateWithdrawal(language, "amount")}</b>
💰 ${amount}

<b>${translateWithdrawal(language, "network")}</b>
${state.network}

<b>${translateWithdrawal(language, "walletAddress")}</b>
<pre>${maskAddress(state.address)}</pre>

${translateWithdrawal(language, "confirmPrompt")}
`;
}

export function withdrawalMenuContent(wallet, language = "en") {
  const availableBalance = `$${formatMoney(
    fromMinorUnits(wallet?.availableBalance ?? 0),
  )}`;

  return `
<b>${translateWithdrawal(language, "withdrawalMenu")}</b>
━━━━━━━━━━━━━━

<b>${translateWithdrawal(language, "availableBalance")}</b>
💰 ${availableBalance}

${translateWithdrawal(language, "chooseNetwork")}
`;
}

export function withdrawalHistoryContent(
  withdrawals,
  page,
  totalPages,
  language = "en",
) {
  if (!withdrawals.length) {
    return `
<b>${translateWithdrawal(language, "withdrawalHistory")}</b>
━━━━━━━━━━━━━━

${translateWithdrawal(language, "noWithdrawalHistory")}
`;
  }

  const records = withdrawals.map((withdrawal, index) => {
    const amount = `$${formatMoney(fromMinorUnits(withdrawal.amount))}`;

    return `
<b>${index + 1}. ${amount}</b>
<b>${translateWithdrawal(language, "reference")}:</b>
<code>${withdrawal.reference}</code>

<b>${translateWithdrawal(language, "network")}:</b> ${withdrawal.network}
<b>${translateWithdrawal(language, "status")}:</b> ${withdrawal.status.toUpperCase()}
<b>Date:</b> ${new Date(withdrawal.createdAt).toLocaleString()}
`;
  });

  return `
<b>📜 ${translateWithdrawal(language, "withdrawalHistory")}</b>
━━━━━━━━━━━━━━
${records.join("\n")}
━━━━━━━━━━━━━━
Page ${page} of ${totalPages}
`;
}
