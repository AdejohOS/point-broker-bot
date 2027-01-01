import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateWithdrawal } from "./withdrawal.translations.js";

const DATE_LOCALES = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  zh: "zh-CN",
  hi: "hi-IN",
  ru: "ru-RU",
  ar: "ar",
};

const STATUS_KEYS = {
  pending: "pending",
  completed: "completed",
  rejected: "rejected",
};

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

const NETWORK_KEYS = {
  BTC: "networkBtc",
  TRC20: "networkTrc20",
  ERC20: "networkErc20",
  ETH: "networkEth",
  LTC: "networkLtc",
  SOL: "networkSol",
  BSC: "networkBsc",
};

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

    const status = String(withdrawal.status || "pending").toLowerCase();
    const statusKey = STATUS_KEYS[status];
    const translatedStatus = statusKey
      ? translateWithdrawal(language, statusKey)
      : withdrawal.status;

    const networkKey = NETWORK_KEYS[withdrawal.network];
    const network = networkKey
      ? translateWithdrawal(language, networkKey)
      : withdrawal.network;

    const date = new Date(withdrawal.createdAt).toLocaleString(
      DATE_LOCALES[language] || DATE_LOCALES.en,
    );

    return `
<b>${index + 1}. ${amount}</b>
<b>${translateWithdrawal(language, "reference")}:</b>
<code>${withdrawal.reference}</code>

<b>${translateWithdrawal(language, "network")}:</b> ${network}
<b>${translateWithdrawal(language, "status")}:</b> ${translatedStatus}
<b>${translateWithdrawal(language, "date")}:</b> ${date}
`;
  });

  return `
<b>📜 ${translateWithdrawal(language, "withdrawalHistory")}</b>
━━━━━━━━━━━━━━
${records.join("\n")}
━━━━━━━━━━━━━━
${translateWithdrawal(language, "page")} ${page} / ${totalPages}
`;
}
