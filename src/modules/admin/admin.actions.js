import { isAdmin } from "../../config/admin.js";
import { adminKeyboard, searchUserKeyboard } from "./admin.keyboard.js";

import { Markup } from "telegraf";
import {
  setAdminState,
  getAdminState,
  clearAdminState,
} from "./admin.state.js";
import { sendConfirmation } from "./admin.helpers.js";
import { AdminService } from "./admin.service.js";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { CREDIT_SOURCES } from "../../utils/references.js";
import {
  adminWithdrawalMenuKeyboard,
  withdrawalListKeyboard,
  adminWithdrawalDetailsKeyboard,
} from "./admin.withdrawal.keyboard.js";
import { WithdrawalService } from "../withdrawal/withdrawal.service.js";
import {
  withdrawalListContent,
  adminWithdrawalDetailsContent,
} from "./admin.withdrawal.content.js";
import { EscrowService } from "../escrow/escrow.service.js";
import { UserRepository } from "../user/user.repository.js";
import {
  adminDisputeContent,
  pendingDisputesContent,
} from "./admin.dispute.content.js";
import {
  adminDisputeKeyboard,
  pendingDisputesKeyboard,
} from "./admin.dispute.keyboard.js";
import { adminStatisticsKeyboard } from "./admin.keyboard.js";
import { statisticsContent } from "./admin.content.js";
import { escapeHtml, styledButton } from "../../utils/telegram.js";
import { translateWithdrawal } from "./admin.withdrawal.translations.js";

export function registerAdminAction(bot) {
  bot.action("ADMIN_PANEL", async (ctx) => {
    await ctx.answerCbQuery();

    if (!isAdmin(ctx.from.id)) {
      return ctx.answerCbQuery("❌ Unauthorized", {
        show_alert: true,
      });
    }

    await ctx.editMessageText("🛠 *Admin Panel*", {
      parse_mode: "Markdown",

      reply_markup: adminKeyboard().reply_markup,
    });
  });
  bot.action("ADMIN_STATS", async (ctx) => {
    await ctx.answerCbQuery();

    const stats = await AdminService.getStatistics();

    await ctx.editMessageText(statisticsContent(stats), {
      parse_mode: "HTML",
      reply_markup: adminStatisticsKeyboard().reply_markup,
    });
  });
  bot.action("ADMIN_CREDIT", async (ctx) => {
    await ctx.answerCbQuery();

    setAdminState(ctx.from.id, {
      action: "credit",
    });

    await ctx.editMessageText("How would you like to find the user?", {
      reply_markup: searchUserKeyboard().reply_markup,
    });
  });
  bot.action("ADMIN_DEBIT", async (ctx) => {
    await ctx.answerCbQuery();

    setAdminState(ctx.from.id, {
      action: "debit",
    });

    await ctx.editMessageText("How would you like to find the user?", {
      reply_markup: searchUserKeyboard().reply_markup,
    });
  });
  bot.action("SEARCH_USERNAME", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getAdminState(ctx.from.id);

    setAdminState(ctx.from.id, {
      ...state,
      step: "SEARCH_USERNAME",
      startedAt: Date.now(),
    });

    await ctx.reply(
      "Enter the user's username, including @. Example: @username001",
      {
        reply_markup: {
          force_reply: true,
        },
      },
    );
  });

  bot.action("SEARCH_ADDRESS", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getAdminState(ctx.from.id);
    setAdminState(ctx.from.id, {
      ...state,
      step: "SEARCH_ADDRESS",
    });

    await ctx.reply("Paste an existing deposit address assigned to the user.", {
      reply_markup: {
        force_reply: true,
      },
    });
  });

  bot.action(/^NETWORK_SOURCE:([A-Z0-9_]+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getAdminState(ctx.from.id);

    if (!state || state.action !== "credit" || state.step !== "ENTER_NETWORK") {
      return ctx.reply(
        "This wallet credit session has expired. Please start again.",
      );
    }

    const selectedNetwork = CREDIT_SOURCES.find(
      (source) => source.value === ctx.match[1],
    );

    if (!selectedNetwork) {
      return ctx.reply("Unsupported deposit source. Please select again.");
    }

    setAdminState(ctx.from.id, {
      ...state,
      network: selectedNetwork.label,
      step: "CONFIRM",
      txHash: null,
      notes: null,
    });

    return sendConfirmation(ctx);
  });

  bot.action("CONFIRM_WALLET_ACTION", async (ctx) => {
    console.log("1. Confirm clicked");

    await ctx.answerCbQuery();

    const state = getAdminState(ctx.from.id);

    if (
      !state ||
      state.step !== "CONFIRM" ||
      !["credit", "debit"].includes(state.action) ||
      !state.user ||
      !Number.isSafeInteger(state.amount) ||
      state.amount <= 0 ||
      (state.action === "debit" &&
        (typeof state.notes !== "string" || !state.notes.trim()))
    ) {
      return ctx.reply(
        "This wallet action is invalid or has expired. Please start again.",
      );
    }

    try {
      let wallet;

      if (state.action === "credit") {
        wallet = await AdminService.creditWallet(state, ctx.from.id);
      } else if (state.action === "debit") {
        wallet = await AdminService.debitWallet(state, ctx.from.id);
      } else {
        throw new Error("Invalid wallet action.");
      }

      clearAdminState(ctx.from.id);

      const actionTitle =
        state.action === "debit"
          ? "Wallet Debited Successfully"
          : "Wallet Credited Successfully";

      const actionWord = state.action === "debit" ? "debited" : "credited";

      await ctx.editMessageText(
        `✅ <b>${actionTitle}</b>

👤 <b>User:</b> ${
          state.user.username ? `@${state.user.username}` : state.user.firstName
        }

💰 <b>Amount:</b> <b>$${formatMoney(fromMinorUnits(state.amount))}</b>

💳 <b>New Balance:</b> <b>$${formatMoney(fromMinorUnits(wallet.availableBalance))}</b>

📩 The user has been notified.`,
        {
          parse_mode: "HTML",
        },
      );

      try {
        const emoji = state.action === "debit" ? "💸" : "🎉";

        const userTitle =
          state.action === "debit" ? "Account Debited" : "Account Credited";

        await ctx.telegram.sendMessage(
          state.user.telegramId,
          `${emoji} <b>${userTitle}</b>

Your account has been ${
            state.action === "debit" ? "debited" : "credited"
          } successfully.

💰 <b>Amount:</b> <b>$${formatMoney(fromMinorUnits(state.amount))}</b>
${
  state.action === "credit"
    ? `\n🌐 <b>Deposit Source:</b> ${state.network}`
    : `\n📝 <b>Reason:</b> ${escapeHtml(state.notes)}`
}

💳 <b>New Balance:</b> <b>$${formatMoney(fromMinorUnits(wallet.availableBalance))}</b>

Thank you for using Point Broker.`,
          {
            parse_mode: "HTML",
          },
        );
      } catch (err) {
        console.error("Failed to notify user:", err);
      }

      console.log("5. Done");
    } catch (error) {
      console.error("ERROR:", error);
      await ctx.reply(error.message);
    }
  });

  bot.action("CANCEL_WALLET_ACTION", async (ctx) => {
    await ctx.answerCbQuery();

    clearAdminState(ctx.from.id);

    await ctx.editMessageText("Wallet credit cancelled.");
  });

  bot.action(
    "ADMIN_WITHDRAWALS",

    async (ctx) => {
      await ctx.answerCbQuery();

      await ctx.editMessageText(
        `💸 <b>Withdrawal Center</b>

Choose a category.`,

        {
          parse_mode: "HTML",

          reply_markup: adminWithdrawalMenuKeyboard().reply_markup,
        },
      );
    },
  );

  bot.action(/^ADMIN_WITHDRAWAL_LIST:(.+):(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const status = ctx.match[1];
    const page = Number(ctx.match[2]);

    const result = await WithdrawalService.listByStatus(status, page);

    const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

    await ctx.editMessageText(
      withdrawalListContent(
        status.toUpperCase(),
        result.withdrawals,
        page,
        totalPages,
      ),
      {
        parse_mode: "HTML",
        reply_markup: withdrawalListKeyboard(
          status,
          page,
          totalPages,
          result.withdrawals,
        ).reply_markup,
      },
    );
  });
  bot.action(
    /^ADMIN_VIEW_WITHDRAWAL:(.+)$/,

    async (ctx) => {
      await ctx.answerCbQuery();

      const withdrawal = await WithdrawalService.getWithdrawal(ctx.match[1]);

      if (!withdrawal) {
        return ctx.reply("Withdrawal not found.");
      }

      await ctx.editMessageText(adminWithdrawalDetailsContent(withdrawal), {
        parse_mode: "HTML",

        reply_markup: adminWithdrawalDetailsKeyboard(withdrawal).reply_markup,
      });
    },
  );

  // Step 1: Ask admin to confirm that payment has been sent
  bot.action(/^ADMIN_MARK_PAID:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const withdrawalId = ctx.match[1];

    try {
      const withdrawal = await WithdrawalService.getWithdrawal(withdrawalId);

      if (!withdrawal) {
        return ctx.reply("Withdrawal not found.");
      }

      if (withdrawal.status !== "pending") {
        return ctx.reply("This withdrawal has already been processed.");
      }

      await ctx.editMessageText(
        `⚠️ <b>Confirm Manual Payout</b>

Are you sure you have successfully sent the cryptocurrency to the user's wallet address?

<b>Reference:</b>
<code>${withdrawal.reference}</code>

<b>Amount:</b>
$${formatMoney(fromMinorUnits(withdrawal.amount))}

<b>Network:</b>
${withdrawal.network}

Only confirm if the payment has actually been sent.`,
        {
          parse_mode: "HTML",
          reply_markup: Markup.inlineKeyboard([
            [
              styledButton(
                "✅ Yes, Payment Sent",
                `ADMIN_CONFIRM_PAID:${withdrawalId}`,
                "success",
              ),
            ],
            [
              styledButton(
                "↩️ Cancel",
                `ADMIN_VIEW_WITHDRAWAL:${withdrawalId}`,
                "primary",
              ),
            ],
          ]).reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(error.message);
    }
  });

  // Step 2: Complete withdrawal after admin confirmation
  bot.action(/^ADMIN_CONFIRM_PAID:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const withdrawal = await WithdrawalService.markAsPaid(
        ctx.match[1],
        ctx.from.id,
      );

      const details = await WithdrawalService.getWithdrawal(withdrawal.id);

      await ctx.editMessageText(
        `✅ <b>Withdrawal Marked as Paid</b>

<b>Reference:</b>
<code>${details.reference}</code>

The withdrawal has been completed successfully.`,
        {
          parse_mode: "HTML",
        },
      );

      const user = await UserRepository.findByTelegramId(details.telegramId);
      const language = user?.preferredLanguage || "en";

      await ctx.telegram.sendMessage(
        details.telegramId,
        `<b>${translateWithdrawal(language, "approvalTitle")}</b>

<b>${translateWithdrawal(language, "reference")}</b>

<code>${details.reference}</code>

💰 $${formatMoney(fromMinorUnits(details.amount))}

${translateWithdrawal(language, "approvalMessage")}`,
        {
          parse_mode: "HTML",
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(error.message);
    }
  });

  bot.action(/^ADMIN_REJECT_WITHDRAWAL:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const withdrawal = await WithdrawalService.reject(
        ctx.match[1],
        ctx.from.id,
      );

      const details = await WithdrawalService.getWithdrawal(withdrawal.id);

      await ctx.editMessageText(
        "❌ <b>Withdrawal Rejected</b>\n\nFunds have been returned to the user's wallet.",
        {
          parse_mode: "HTML",
        },
      );

      const user = await UserRepository.findByTelegramId(details.telegramId);

      const language = user?.preferredLanguage || "en";

      await ctx.telegram.sendMessage(
        details.telegramId,
        `<b>${translateWithdrawal(language, "rejectionTitle")}</b>

<b>${translateWithdrawal(language, "reference")}</b>

<code>${details.reference}</code>

${translateWithdrawal(language, "rejectionMessage")}

${translateWithdrawal(language, "refundMessage")}`,
        {
          parse_mode: "HTML",
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(error.message);
    }
  });

  bot.action(
    "ADMIN_DISPUTES",

    async (ctx) => {
      await ctx.answerCbQuery();
      const language = ctx.state.user?.preferredLanguage || "en";

      await ctx.editMessageText(
        adminDisputeContent(language),

        {
          parse_mode: "HTML",

          reply_markup: adminDisputeKeyboard(language).reply_markup,
        },
      );
    },
  );
  bot.action(
    /^ADMIN_PENDING_DISPUTES:(\d+)$/,

    async (ctx) => {
      await ctx.answerCbQuery();
      const language = ctx.state.user?.preferredLanguage || "en";

      const page = Number(ctx.match[1]);

      const data = await EscrowService.getPendingDisputes(page);

      await ctx.editMessageText(
        pendingDisputesContent(data, language),

        {
          parse_mode: "HTML",

          reply_markup: pendingDisputesKeyboard(
            data.escrows,

            data.page,

            Math.ceil(data.total / data.limit),
            language,
          ).reply_markup,
        },
      );
    },
  );
}
