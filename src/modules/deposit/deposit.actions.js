import { depositKeyboard } from "./deposit.keyboard.js";
import { UserRepository } from "../user/user.repository.js";
import { translateDeposit } from "./deposit.translations.js";
import { MINIMUM_DEPOSIT } from "../../config/config.js";
import { escapeHtml } from "../../utils/telegram.js";

import {
  setDepositState,
  getDepositState,
  clearDepositState,
} from "./deposit.state.js";

export function registerDepositAction(bot) {
  bot.action("DEPOSIT", async (ctx) => {
    await ctx.answerCbQuery();

    const user = await UserRepository.findByTelegramId(ctx.from.id);
    const language = user?.preferredLanguage || "en";

    await ctx.editMessageText(translateDeposit(language, "chooseNetwork"), {
      reply_markup: depositKeyboard(language).reply_markup,
    });
  });

  // Shared handler for all deposit networks.

  const registerNetworkAction = (callback, network) => {
    bot.action(callback, async (ctx) => {
      await ctx.answerCbQuery();

      const user = await UserRepository.findByTelegramId(ctx.from.id);
      const language = user?.preferredLanguage || "en";

      setDepositState(ctx.from.id, {
        network,
        step: "AMOUNT",
      });

      return ctx.reply(
        `<b>${translateDeposit(language, "enterAmount")}</b>\n\n` +
          `<b>${translateDeposit(language, "minimumDeposit")}</b>\n\n` +
          `<b>$${MINIMUM_DEPOSIT.toFixed(2)}</b>`,
        {
          parse_mode: "HTML",
          reply_markup: {
            force_reply: true,
          },
        },
      );
    });
  };

  registerNetworkAction("DEPOSIT_BTC", "BTC");
  registerNetworkAction("DEPOSIT_TRC20", "TRC20");
  registerNetworkAction("DEPOSIT_ETH", "ETH");
  registerNetworkAction("DEPOSIT_SOL", "SOL");
  registerNetworkAction("DEPOSIT_LTC", "LTC");
  registerNetworkAction("DEPOSIT_BSC", "BSC");
  registerNetworkAction("DEPOSIT_ERC20", "ERC20");

  bot.action("I_HAVE_DEPOSITED", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getDepositState(ctx.from.id);

    if (
      !state ||
      state.step !== "AWAITING_CONFIRMATION" ||
      !state.amount ||
      !state.address
    ) {
      const user = await UserRepository.findByTelegramId(ctx.from.id);
      const language = user?.preferredLanguage || "en";

      return ctx.reply(translateDeposit(language, "sessionExpired"));
    }

    const user = await UserRepository.findByTelegramId(ctx.from.id);

    if (!user) {
      return ctx.reply("User not found. Please contact support.");
    }

    const admins = await UserRepository.findAdmins();

    if (admins.length === 0) {
      console.error("No admins found for deposit notification.");

      return ctx.reply(
        "Your deposit report could not be forwarded. Please contact support.",
      );
    }

    const networkNames = {
      BTC: "Bitcoin (BTC)",
      TRC20: "USDT (TRC20)",
      ETH: "Ethereum (ETH)",
      SOL: "Solana (SOL)",
      LTC: "Litecoin (LTC)",
      BSC: "BNB Smart Chain (BSC)",
      ERC20: "USDT (ERC20)",
    };

    const network = networkNames[state.network] || state.network;
    const amountCents = Number(state.amount);

    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      return ctx.reply(
        "Invalid deposit amount. Please start your deposit again.",
      );
    }

    // Recalculate the fee if it wasn't saved in the deposit state.
    const feeCents =
      Number.isSafeInteger(state.feeCents) && state.feeCents >= 0
        ? state.feeCents
        : Math.round(amountCents * 0.02);

    const totalCents =
      Number.isSafeInteger(state.totalCents) && state.totalCents > 0
        ? state.totalCents
        : amountCents + feeCents;

    const amount = (amountCents / 100).toFixed(2);
    const fee = (feeCents / 100).toFixed(2);
    const total = (totalCents / 100).toFixed(2);

    const adminMessage = `🔔 <b>User Reports Deposit Payment</b>

👤 <b>Name:</b> ${escapeHtml(
      [user.firstName, user.lastName].filter(Boolean).join(" ") || "Unknown",
    )}
📛 <b>Username:</b> ${escapeHtml(
      user.username ? `@${user.username}` : "No username",
    )}
🆔 <b>Telegram ID:</b> <code>${ctx.from.id}</code>

🌐 <b>Network:</b> ${escapeHtml(network)}
💵 <b>Account Credit:</b> $${amount}
🧾 <b>Transaction Fee (2%):</b> $${fee}
💳 <b>Total Reported Payable:</b> $${total}
🏦 <b>Address:</b> <code>${escapeHtml(state.address)}</code>

🟡 <b>Status:</b> Awaiting admin verification.

The user has reported sending the payment. Verify the blockchain transaction before crediting the wallet.`;

    let notified = 0;

    for (const admin of admins) {
      try {
        await ctx.telegram.sendMessage(admin.telegramId, adminMessage, {
          parse_mode: "HTML",
        });

        notified++;
        console.log(`Deposit report sent to admin ${admin.telegramId}`);
      } catch (error) {
        console.error(
          `Failed to notify admin ${admin.telegramId}:`,
          error.message,
        );
      }
    }

    if (notified === 0) {
      return ctx.reply(
        "Your deposit report could not be delivered. Please contact support.",
      );
    }

    const language = user.preferredLanguage || "en";

    clearDepositState(ctx.from.id);

    await ctx.editMessageText(translateDeposit(language, "notificationSent"));
  });
}
