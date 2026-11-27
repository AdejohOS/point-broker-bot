import { Markup } from "telegraf";

import { UserService } from "../user/user.service.js";
import { TransactionsService } from "./transactions.service.js";
import { transactionsMessage } from "./transactions.content.js";
import { styledButton } from "../../utils/telegram.js";

function transactionsKeyboard(filter, page, totalPages) {
  const categories = [
    { label: "All", value: "all" },
    { label: "Credit", value: "credit" },
    { label: "Debit", value: "debit" },
    { label: "Escrow", value: "escrow" },
    { label: "Shop", value: "shop" },
  ];

  const categoryButtons = categories.map((category) =>
    styledButton(
      category.value === filter ? `✓ ${category.label}` : category.label,
      `TRANSACTIONS:${category.value}:1`,
      category.value === filter ? "success" : "primary",
    ),
  );

  const paginationButtons = [];

  if (page > 1) {
    paginationButtons.push(
      styledButton(
        "⬅️ Previous",
        `TRANSACTIONS:${filter}:${page - 1}`,
        "primary",
      ),
    );
  }

  if (page < totalPages) {
    paginationButtons.push(
      styledButton("Next ➡️", `TRANSACTIONS:${filter}:${page + 1}`, "primary"),
    );
  }

  return Markup.inlineKeyboard([
    categoryButtons,
    ...(paginationButtons.length ? [paginationButtons] : []),
    [styledButton("👤 Back to Profile", "PROFILE", "primary")],
    [styledButton("🏠 Main Menu", "MAIN_MENU", "success")],
  ]);
}

async function showTransactions(ctx, filter = "all", page = 1) {
  const user = await UserService.registerTelegramUser(ctx.from);

  const result = await TransactionsService.getHistory(user.id, page, filter);

  const message = transactionsMessage(result);

  try {
    await ctx.editMessageText(message, {
      parse_mode: "HTML",
      reply_markup: transactionsKeyboard(
        result.filter,
        result.page,
        result.totalPages,
      ).reply_markup,
    });
  } catch (error) {
    // Telegram returns 400 if the message and buttons are unchanged.
    if (
      error.response?.error_code === 400 &&
      error.response?.description?.includes("message is not modified")
    ) {
      return;
    }

    throw error;
  }
}

export function registerTransactionsAction(bot) {
  bot.action("TRANSACTIONS", async (ctx) => {
    try {
      await ctx.answerCbQuery();
    } catch (error) {
      console.warn("Callback already expired or answered:", error.description);
      return;
    }

    try {
      await showTransactions(ctx);
    } catch (error) {
      console.error("Transaction history error:", error);

      await ctx.reply("Unable to load transaction history. Please try again.");
    }
  });

  bot.action(
    /^TRANSACTIONS:(all|credit|debit|escrow|shop):(\d+)$/,
    async (ctx) => {
      try {
        await ctx.answerCbQuery();
      } catch (error) {
        console.warn(
          "Callback already expired or answered:",
          error.description,
        );
        return;
      }

      try {
        const page = Math.max(1, Number(ctx.match[2]));

        await showTransactions(ctx, ctx.match[1], page);
      } catch (error) {
        console.error("Transaction filter error:", error);

        await ctx.reply("Unable to load transactions. Please try again.");
      }
    },
  );
}
