import { AddressService } from "../address/address.service.js";
import { UserRepository } from "../user/user.repository.js";
import { depositMessage } from "./deposit.content.js";
import { depositAddressKeyboard } from "./deposit.keyboard.js";
import { translateDeposit } from "./deposit.translations.js";
import { FIXED_DEPOSIT_ADDRESSES } from "../../config/config.js";
import { MINIMUM_DEPOSIT } from "../../config/config.js";
import { toMinorUnits } from "../../utils/money.js";
import { escapeHtml } from "../../utils/telegram.js";
import {
  getDepositState,
  setDepositState,
  clearDepositState,
} from "./deposit.state.js";

const NETWORK_NAMES = {
  BTC: "Bitcoin (BTC)",
  TRC20: "USDT (TRC20)",
  ERC20: "USDT (ERC20)",
  ETH: "Ethereum (ETH)",
  SOL: "Solana (SOL)",
  LTC: "Litecoin (LTC)",
  BSC: "BNB Smart Chain (BSC)",
};

export function registerDepositHandler(bot) {
  bot.on("text", async (ctx, next) => {
    if (ctx.chat.type !== "private") {
      return next();
    }

    const state = getDepositState(ctx.from.id);

    if (!state || state.step !== "AMOUNT") {
      return next();
    }

    const user = await UserRepository.findByTelegramId(ctx.from.id);

    if (!user) {
      clearDepositState(ctx.from.id);
      return ctx.reply(translateDeposit("en", "startRequired"));
    }

    const language = user.preferredLanguage || "en";

    const rawAmount = ctx.message.text.trim();

    // Accept amounts such as 20, 20.50, or 100.00.
    if (!/^\d+(\.\d{1,2})?$/.test(rawAmount)) {
      return ctx.reply(translateDeposit(language, "invalidAmount"));
    }

    let amountCents;

    try {
      amountCents = toMinorUnits(rawAmount);
    } catch {
      return ctx.reply(translateDeposit(language, "invalidAmount"));
    }

    // Minimum deposit applies to the amount credited to the wallet.
    if (amountCents < MINIMUM_DEPOSIT * 100) {
      return ctx.reply(
        translateDeposit(language, "minimumDeposit", {
          amount: MINIMUM_DEPOSIT.toFixed(2),
        }),
      );
    }

    // Calculate the 2% fee using integer cents.
    const feeCents = Math.round(amountCents * 0.02);
    const totalCents = amountCents + feeCents;

    let address;

    // Use hard-coded addresses for the four new networks.
    const fixedAddress = FIXED_DEPOSIT_ADDRESSES[state.network];

    if (fixedAddress) {
      if (fixedAddress.startsWith("YOUR_")) {
        return ctx.reply(translateDeposit(language, "noAddress"));
      }

      address = { address: fixedAddress };
    } else {
      // Keep the existing address-pool system for BTC and TRC20.
      try {
        address = await AddressService.getOrAssignAddress(
          user.id,
          state.network,
        );
      } catch (error) {
        if (error.message === "NO_AVAILABLE_ADDRESS") {
          return ctx.reply(translateDeposit(language, "noAddress"));
        }

        throw error;
      }
    }

    if (!address?.address) {
      return ctx.reply(translateDeposit(language, "noAddress"));
    }

    setDepositState(ctx.from.id, {
      ...state,
      amount: amountCents,
      feeCents,
      totalCents,
      address: address.address,
      step: "AWAITING_CONFIRMATION",
    });

    const displayNetwork = NETWORK_NAMES[state.network] || state.network;

    // Notify admins that the user has started a deposit.
    const admins = await UserRepository.findAdmins();

    if (!admins.length) {
      console.error("No admins found to notify about deposit.");
    } else {
      for (const admin of admins) {
        try {
          const adminMessage = `🆕 <b>New Deposit Request</b>

👤 <b>User:</b> ${escapeHtml(user.firstName ?? "Unknown")}
${user.username ? escapeHtml(`@${user.username}`) : "No username"}

🌐 <b>Network:</b> ${escapeHtml(displayNetwork)}
💵 <b>Wallet Credit:</b> $${(amountCents / 100).toFixed(2)}
🧾 <b>Transaction Fee (2%):</b> $${(feeCents / 100).toFixed(2)}
💳 <b>Total Payable:</b> $${(totalCents / 100).toFixed(2)}
🏦 <b>Address:</b> <pre>${escapeHtml(address.address)}</pre>

🟡 <b>Status:</b> Awaiting payment confirmation.
The user has not yet confirmed payment.`;

          await ctx.telegram.sendMessage(admin.telegramId, adminMessage, {
            parse_mode: "HTML",
          });

          console.log(`Deposit notification sent to admin ${admin.telegramId}`);
        } catch (error) {
          console.error(
            `Failed to notify admin ${admin.telegramId}:`,
            error.message,
          );
        }
      }
    }

    return ctx.reply(
      depositMessage(
        state.network,
        amountCents / 100,
        address.address,
        language,
        feeCents / 100,
        totalCents / 100,
      ),
      {
        parse_mode: "HTML",
        reply_markup: depositAddressKeyboard(language).reply_markup,
      },
    );
  });
}
