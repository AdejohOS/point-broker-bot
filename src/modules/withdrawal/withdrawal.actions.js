import { Markup } from "telegraf";

import {
  withdrawalConfirmKeyboard,
  withdrawalMenuKeyboard,
} from "./withdrawal.keyboard.js";

import {
  getWithdrawalState,
  setWithdrawalState,
  clearWithdrawalState,
} from "./withdrawal.state.js";

import { UserRepository } from "../user/user.repository.js";
import { WalletAddressService } from "../wallet/wallet.address.service.js";
import {
  withdrawalConfirmationContent,
  withdrawalMenuContent,
} from "./withdrawal.content.js";
import { WalletRepository } from "../wallet/wallet.repository.js";
import { WithdrawalService } from "./withdrawal.service.js";
import { translateWithdrawal } from "./withdrawal.translations.js";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { styledButton } from "../../utils/telegram.js";
import { withdrawalHistoryContent } from "./withdrawal.content.js";
import { withdrawalHistoryKeyboard } from "./withdrawal.keyboard.js";

export function registerWithdrawalActions(bot) {
  // Withdrawal menu
  bot.action("WITHDRAWAL_MENU", async (ctx) => {
    await ctx.answerCbQuery();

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
    const wallet = await WalletRepository.findByUserId(user.id);

    await ctx.editMessageText(withdrawalMenuContent(wallet, language), {
      parse_mode: "HTML",
      reply_markup: withdrawalMenuKeyboard(language).reply_markup,
    });
  });

  // Start withdrawal
  bot.action("WITHDRAW", async (ctx) => {
    await ctx.answerCbQuery();

    const user = await UserRepository.findByTelegramId(ctx.from.id);
    const language = user?.preferredLanguage || "en";

    setWithdrawalState(ctx.from.id, {
      step: "AMOUNT",
    });

    await ctx.reply(translateWithdrawal(language, "enterAmount"), {
      reply_markup: {
        force_reply: true,
      },
    });
  });

  // Select withdrawal network
  bot.action(/^WITHDRAW_NETWORK:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getWithdrawalState(ctx.from.id);
    const user = await UserRepository.findByTelegramId(ctx.from.id);

    if (!user || !state?.amount) {
      return ctx.reply(
        translateWithdrawal(
          user?.preferredLanguage || "en",
          "incompleteRequest",
        ),
      );
    }

    const language = user.preferredLanguage || "en";
    const network = ctx.match[1];

    const supportedNetworks = [
      "BTC",
      "TRC20",
      "ERC20",
      "ETH",
      "LTC",
      "SOL",
      "BSC",
    ];

    if (!supportedNetworks.includes(network)) {
      return ctx.reply(translateWithdrawal(language, "error"));
    }

    const saved = await WalletAddressService.get(user.id, network);

    if (saved) {
      const updatedState = {
        ...state,
        network,
        address: saved.address,
        step: "CONFIRM",
      };

      setWithdrawalState(ctx.from.id, updatedState);

      return ctx.reply(withdrawalConfirmationContent(updatedState, language), {
        parse_mode: "HTML",
        reply_markup: withdrawalConfirmKeyboard(language).reply_markup,
      });
    }

    setWithdrawalState(ctx.from.id, {
      ...state,
      network,
      step: "ADDRESS",
    });

    return ctx.reply(translateWithdrawal(language, "enterAddress", network), {
      reply_markup: {
        force_reply: true,
      },
    });
  });

  // Change withdrawal address
  bot.action("CHANGE_WITHDRAW_ADDRESS", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getWithdrawalState(ctx.from.id);
    const user = await UserRepository.findByTelegramId(ctx.from.id);
    const language = user?.preferredLanguage || "en";

    if (!state?.network) {
      return ctx.reply(translateWithdrawal(language, "incompleteRequest"));
    }

    setWithdrawalState(ctx.from.id, {
      ...state,
      step: "ADDRESS",
    });

    await ctx.reply(
      translateWithdrawal(language, "enterAddress", state.network),
      {
        reply_markup: {
          force_reply: true,
        },
      },
    );
  });

  // Confirm withdrawal
  bot.action("WITHDRAW_CONFIRM", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getWithdrawalState(ctx.from.id);
    const user = await UserRepository.findByTelegramId(ctx.from.id);
    const language = user?.preferredLanguage || "en";

    if (
      !state ||
      state.step !== "CONFIRM" ||
      !state.amount ||
      !state.network ||
      !state.address
    ) {
      return ctx.reply(translateWithdrawal(language, "incompleteRequest"));
    }

    try {
      const withdrawal = await WithdrawalService.create(ctx.from.id, state);

      const admins = await UserRepository.findAdmins();

      for (const admin of admins) {
        const adminLanguage = admin.preferredLanguage || "en";

        const adminMessage = `
<b>${translateWithdrawal(adminLanguage, "newWithdrawalRequest")}</b>

<b>${translateWithdrawal(adminLanguage, "reference")}</b>
<code>${withdrawal.reference}</code>

<b>${translateWithdrawal(adminLanguage, "user")}</b>
@${user.username || "N/A"}

<b>${translateWithdrawal(adminLanguage, "name")}</b>
${user.firstName || "N/A"}

<b>${translateWithdrawal(adminLanguage, "amount")}</b>
💰 $${formatMoney(fromMinorUnits(withdrawal.amount))}

<b>${translateWithdrawal(adminLanguage, "network")}</b>
${withdrawal.network}

<b>${translateWithdrawal(adminLanguage, "walletAddress")}</b>
<code>${withdrawal.address}</code>
 
<b>${translateWithdrawal(adminLanguage, "status")}</b>
🟡 ${translateWithdrawal(adminLanguage, "pendingApproval")}
`;

        await ctx.telegram.sendMessage(admin.telegramId, adminMessage, {
          parse_mode: "HTML",
          reply_markup: Markup.inlineKeyboard([
            [
              styledButton(
                translateWithdrawal(adminLanguage, "reviewWithdrawal"),
                `ADMIN_VIEW_WITHDRAWAL:${withdrawal.id}`,
                "primary",
              ),
            ],
          ]).reply_markup,
        });
      }

      clearWithdrawalState(ctx.from.id);

      await ctx.editMessageText(
        `
<b>${translateWithdrawal(language, "submitted")}</b>

<b>${translateWithdrawal(language, "reference")}</b>

<code>${withdrawal.reference}</code>

<b>${translateWithdrawal(language, "status")}</b>

🟡 ${translateWithdrawal(language, "pendingApproval")}
`,
        {
          parse_mode: "HTML",
        },
      );
    } catch (error) {
      console.error("Withdrawal submission failed:", error);

      await ctx.reply(translateWithdrawal(language, "error"));
    }
  });

  // Cancel withdrawal
  bot.action("CANCEL_WITHDRAWAL", async (ctx) => {
    await ctx.answerCbQuery();

    clearWithdrawalState(ctx.from.id);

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
    const wallet = await WalletRepository.findByUserId(user.id);

    await ctx.editMessageText(withdrawalMenuContent(wallet, language), {
      parse_mode: "HTML",
      reply_markup: withdrawalMenuKeyboard(language).reply_markup,
    });
  });
  // Open withdrawal history
  bot.action("WITHDRAW_HISTORY", async (ctx) => {
    await ctx.answerCbQuery();

    let language = ctx.state.user?.preferredLanguage || "en";

    try {
      const user = await UserRepository.findByTelegramId(ctx.from.id);
      language = user?.preferredLanguage || language;

      const result = await WithdrawalService.listByUser(ctx.from.id, 1);

      const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

      await ctx.editMessageText(
        withdrawalHistoryContent(result.withdrawals, 1, totalPages, language),
        {
          parse_mode: "HTML",
          reply_markup: withdrawalHistoryKeyboard(1, totalPages, language)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error("Withdrawal history error:", error);
      await ctx.reply(translateWithdrawal(language, "historyLoadError"));
    }
  });

  // Withdrawal history pagination
  bot.action(/^WITHDRAW_HISTORY_PAGE:(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    let language = ctx.state.user?.preferredLanguage || "en";

    try {
      const page = Number(ctx.match[1]);

      const user = await UserRepository.findByTelegramId(ctx.from.id);
      language = user?.preferredLanguage || language;

      const result = await WithdrawalService.listByUser(ctx.from.id, page);

      const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

      // Prevent invalid page requests
      if (page < 1 || page > totalPages) {
        return ctx.answerCbQuery(translateWithdrawal(language, "invalidPage"));
      }

      await ctx.editMessageText(
        withdrawalHistoryContent(
          result.withdrawals,
          page,
          totalPages,
          language,
        ),
        {
          parse_mode: "HTML",
          reply_markup: withdrawalHistoryKeyboard(page, totalPages, language)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error("Withdrawal history pagination error:", error);
      await ctx.reply(translateWithdrawal(language, "historyLoadError"));
    }
  });
}
