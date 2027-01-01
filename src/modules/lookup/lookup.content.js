import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateLookup } from "./lookup.translations.js";

const languageLocales = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  zh: "zh-CN",
  hi: "hi-IN",
  ru: "ru-RU",
  ar: "ar",
};

export function userLookupContent(language = "en") {
  return `👥 <b>${translateLookup(language, "userLookupTitle")}</b>

${translateLookup(language, "chooseSearch")}`;
}

export function userDetailsContent(user, language = "en") {
  const translate = (key) => translateLookup(language, key);
  const locale = languageLocales[language] ?? languageLocales.en;
  const joined = new Intl.DateTimeFormat(locale).format(
    new Date(user.createdAt),
  );
  const availableBalance = fromMinorUnits(user.availableBalance ?? 0);
  const lockedBalance = fromMinorUnits(user.lockedBalance ?? 0);
  const totalBalance = fromMinorUnits(
    Number(user.availableBalance ?? 0) + Number(user.lockedBalance ?? 0),
  );

  return `👤 <b>${translate("profileTitle")}</b>
━━━━━━━━━━━━━━━━━━
👤 <b>${translate("name")}:</b> ${user.firstName}
📛 <b>${translate("username")}:</b> ${user.username ? `@${user.username}` : translate("notSet")}
🆔 <b>${translate("telegramId")}:</b> <code>${user.telegramId}</code>

💰 <b>${translate("wallet")}</b>
${translate("available")}:<b> $${formatMoney(availableBalance)}</b>
${translate("locked")}:<b> $${formatMoney(lockedBalance)}</b>
${translate("total")}:<b> $${formatMoney(totalBalance)}</b>

📥 <b>${translate("depositAddresses")}</b>
${translate("btc")}: <code>${user.btcAddress ?? translate("notAssigned")}</code>
${translate("usdtTrc20")}: <code>${user.usdtAddress ?? translate("notAssigned")}</code>

🛡 <b>${translate("account")}</b>
${translate("joined")}: ${joined}`;
}

export function lockedFundsContent(result, language = "en") {
  const { summary, wallet, issues } = result;

  const formatAmount = (amount) =>
    `$${formatMoney(fromMinorUnits(amount ?? 0))}`;
  const translate = (key) => translateLookup(language, key);

  const difference = summary.difference ?? 0;

  return `🔍 <b>${translate("lockedFundsTitle")}</b>
━━━━━━━━━━━━━━━━━━

💰 <b>${translate("wallet")}</b>
${translate("available")}: ${formatAmount(wallet.availableBalance)}
${translate("actualLocked")}: ${formatAmount(wallet.actualLockedBalance)}

📊 <b>${translate("reconciliation")}</b>
${translate("expectedLocked")}: ${formatAmount(summary.expectedLockedAmount)}
${translate("difference")}: ${formatAmount(difference)}
${translate("unresolved")}: ${formatAmount(summary.unresolvedAmount)}

📁 <b>${translate("activeRecords")}</b>
${translate("escrows")}: ${summary.activeEscrows}
${translate("orders")}: ${summary.activeOrders}
${translate("withdrawals")}: ${summary.pendingWithdrawals}

⚠️ <b>${translate("findings")}:</b> ${summary.issueCount}

${
  issues.length
    ? issues
        .slice(0, 10)
        .map(
          (issue, index) =>
            `${index + 1}. <b>${translate(issue.severity.toLowerCase())}</b>\n${issue.message}`,
        )
        .join("\n\n")
    : translate("noDiscrepancies")
}

━━━━━━━━━━━━━━━━━━
<i>${translate("investigationDisclaimer")}</i>`;
}
