import { translateDeposit } from "./deposit.translations.js";
import { escapeHtml } from "../../utils/telegram.js";

const NETWORK_NAMES = {
  BTC: "Bitcoin (BTC)",
  TRC20: "USDT (TRC20)",
  ERC20: "USDT (ERC20)",
  ETH: "Ethereum (ETH)",
  SOL: "Solana (SOL)",
  LTC: "Litecoin (LTC)",
  BSC: "BNB Smart Chain (BSC)",
};

export function depositMessage(
  network,
  amount,
  address,
  language = "en",
  fee = 0,
  total = amount,
) {
  const displayNetwork = NETWORK_NAMES[network] || network;

  return [
    `💰 <b>${escapeHtml(
      translateDeposit(language, "depositTitle", {
        network: displayNetwork,
      }),
    )}</b>`,
    "",
    `💵 <b>${translateDeposit(language, "accountCredit")}:</b> $${Number(amount).toFixed(2)}`,
    `🧾 <b>${translateDeposit(language, "transactionFee")}:</b> $${Number(fee).toFixed(2)}`,
    `💳 <b>${translateDeposit(language, "totalToSend")}:</b> $${Number(total).toFixed(2)}`,
    "",
    "━━━━━━━━━━━━━━",
    `🏦 <b>${escapeHtml(translateDeposit(language, "address"))}</b>`,
    "",
    `<pre>${escapeHtml(address)}</pre>`,
    "",
    `⚠️ ${escapeHtml(
      translateDeposit(language, "warning", {
        network: displayNetwork,
      }),
    )}`,
    "",
    escapeHtml(translateDeposit(language, "instruction")),
  ].join("\n");
}
