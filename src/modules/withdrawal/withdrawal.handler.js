import { translateWithdrawal } from "./withdrawal.translations.js";
import { WalletAddressService } from "../wallet/wallet.address.service.js";
import { getWithdrawalState, setWithdrawalState } from "./withdrawal.state.js";
import {
  withdrawalConfirmKeyboard,
  withdrawalNetworkKeyboard,
} from "./withdrawal.keyboard.js";
import { withdrawalConfirmationContent } from "./withdrawal.content.js";
import { toMinorUnits } from "../../utils/money.js";
import { UserRepository } from "../user/user.repository.js";

export function registerWithdrawalHandler(bot) {
  bot.on("text", async (ctx, next) => {
    if (ctx.chat.type !== "private") {
      return next();
    }

    const state = getWithdrawalState(ctx.from.id);

    if (!state) {
      return next();
    }

    const user = await UserRepository.findByTelegramId(ctx.from.id);

    if (!user) {
      return ctx.reply(
        translateWithdrawal(
          ctx.state.user?.preferredLanguage || "en",
          "userNotFound",
        ),
      );
    }

    const language = user.preferredLanguage || "en";

    if (state.step === "AMOUNT") {
      let amount;

      try {
        amount = toMinorUnits(ctx.message.text.trim());
      } catch {
        return ctx.reply(translateWithdrawal(language, "invalidAmount"));
      }

      const minimumWithdrawal = 5000; // $50.00

      if (amount < minimumWithdrawal) {
        return ctx.reply(translateWithdrawal(language, "minimumAmount"));
      }

      setWithdrawalState(ctx.from.id, {
        step: "NETWORK",
        amount,
      });

      return ctx.reply(translateWithdrawal(language, "selectNetwork"), {
        reply_markup: withdrawalNetworkKeyboard(language).reply_markup,
      });
    }

    if (state.step === "ADDRESS") {
      const address = ctx.message.text.trim();

      if (!address) {
        return ctx.reply(translateWithdrawal(language, "invalidAddress"));
      }

      await WalletAddressService.save(user.id, state.network, address);

      const updatedState = {
        ...state,
        address,
        step: "CONFIRM",
      };

      setWithdrawalState(ctx.from.id, updatedState);

      return ctx.reply(withdrawalConfirmationContent(updatedState, language), {
        parse_mode: "HTML",
        reply_markup: withdrawalConfirmKeyboard(language).reply_markup,
      });
    }

    return next();
  });
}
