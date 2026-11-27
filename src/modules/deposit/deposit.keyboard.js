import { Markup } from "telegraf";
import { translateDeposit } from "./deposit.translations.js";
export function depositKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [Markup.button.callback("₿ Bitcoin (BTC)", "DEPOSIT_BTC")],
    [
      Markup.button.callback("₮ USDT (TRC20)", "DEPOSIT_TRC20"),
      Markup.button.callback("₮ USDT (ERC20)", "DEPOSIT_ERC20"),
    ],
    [
      Markup.button.callback("⟠ Ethereum (ETH)", "DEPOSIT_ETH"),
      Markup.button.callback("Ł Litecoin (LTC)", "DEPOSIT_LTC"),
    ],

    [
      Markup.button.callback("◎ Solana (SOL)", "DEPOSIT_SOL"),
      Markup.button.callback("🔶 BNB | Bep20", "DEPOSIT_BSC"),
    ],

    [
      Markup.button.callback(
        translateDeposit(language, "backToMainMenu"),
        "MAIN_MENU",
      ),
    ],
  ]);
}
export function depositAddressKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateDeposit(language, "deposited"),
        "I_HAVE_DEPOSITED",
      ),
    ],
    [Markup.button.callback(translateDeposit(language, "back"), "DEPOSIT")],
  ]);
}
