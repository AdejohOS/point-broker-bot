import { Markup } from "telegraf";
import { translateWithdrawal } from "./withdrawal.translations.js";
import { styledButton } from "../../utils/telegram.js";

export function withdrawalMenuKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      styledButton(
        translateWithdrawal(language, "newWithdrawal"),
        "WITHDRAW",
        "success",
      ),
    ],
    [
      styledButton(
        translateWithdrawal(language, "savedAddresses"),
        "SAVED_ADDRESSES",
        "primary",
      ),
    ],
    [
      styledButton(
        translateWithdrawal(language, "withdrawalHistory"),
        "WITHDRAW_HISTORY",
        "primary",
      ),
    ],
    [
      styledButton(
        translateWithdrawal(language, "backToMainMenu"),
        "MAIN_MENU",
        "primary",
      ),
    ],
  ]);
}

export function withdrawalConfirmKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      styledButton(
        translateWithdrawal(language, "confirm"),
        "WITHDRAW_CONFIRM",
        "success",
      ),
    ],
    [
      styledButton(
        translateWithdrawal(language, "changeAddress"),
        "CHANGE_WITHDRAW_ADDRESS",
        "primary",
      ),
    ],
    [
      styledButton(
        translateWithdrawal(language, "cancel"),
        "CANCEL_WITHDRAWAL",
        "danger",
      ),
    ],
  ]);
}

export function withdrawalNetworkKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [styledButton("₿ Bitcoin (BTC)", "WITHDRAW_NETWORK:BTC", "primary")],
    [
      styledButton("₮ USDT (TRC20)", "WITHDRAW_NETWORK:TRC20", "primary"),
      styledButton("₮ USDT (ERC20)", "WITHDRAW_NETWORK:ERC20", "primary"),
    ],
    [
      styledButton("⟠ Ethereum (ETH)", "WITHDRAW_NETWORK:ETH", "primary"),
      styledButton("Ł Litecoin (LTC)", "WITHDRAW_NETWORK:LTC", "primary"),
    ],
    [
      styledButton("◎ Solana (SOL)", "WITHDRAW_NETWORK:SOL", "primary"),
      styledButton("🔶 BNB | BEP20", "WITHDRAW_NETWORK:BSC", "primary"),
    ],
    [styledButton(translateWithdrawal(language, "back"), "WALLET", "primary")],
  ]);
}

export function withdrawalHistoryKeyboard(page, totalPages, language = "en") {
  const buttons = [];
  const navigation = [];

  if (page > 1) {
    navigation.push(
      styledButton(
        translateWithdrawal(language, "previous"),
        `WITHDRAW_HISTORY_PAGE:${page - 1}`,
        "primary",
      ),
    );
  }

  if (page < totalPages) {
    navigation.push(
      styledButton(
        translateWithdrawal(language, "next"),
        `WITHDRAW_HISTORY_PAGE:${page + 1}`,
        "primary",
      ),
    );
  }

  if (navigation.length) {
    buttons.push(navigation);
  }

  buttons.push([
    styledButton(
      translateWithdrawal(language, "back"),
      "WITHDRAWAL_MENU",
      "primary",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}
