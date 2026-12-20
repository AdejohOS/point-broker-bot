import { sendEscrowConfirmation } from "./escrow.helpers.js";
import { getEscrowState, setEscrowState } from "./escrow.state.js";
import { UserRepository } from "../user/user.repository.js";
import { getDisputeState, clearDisputeState } from "./escrow.dispute.state.js";
import { EscrowService } from "./escrow.service.js";
import {
  viewEscrowKeyboard,
  escrowUserResultKeyboard,
  escrowUserNotFoundKeyboard,
} from "./escrow.keyboard.js";

import { EscrowRepository } from "./escrow.repository.js";
import { EscrowRatingRepository } from "./escrow.rating.repository.js";

import {
  formatMoney,
  fromMinorUnits,
  toMinorUnits,
} from "../../utils/money.js";
import { Markup } from "telegraf";

export function registerEscrowHandler(bot) {
  bot.on("text", async (ctx, next) => {
    if (ctx.chat.type !== "private") {
      return next();
    }
    const state = getEscrowState(ctx.from.id);

    if (state) {
      if (state.step === "SEARCH_USER") {
        const username = ctx.message.text.trim().replace(/^@/, "");

        if (!/^[a-zA-Z0-9_]{5,32}$/.test(username)) {
          return ctx.reply(
            "Please enter a valid Telegram username, including at least 5 characters. Example: @seller123",
          );
        }

        const seller = await UserRepository.findByUsername(username);
        if (!seller) {
          const enteredUsername = `@${username}`;

          return ctx.reply(
            `❌ <b>User not found!</b>\n\nUser with username "${enteredUsername}" does not exist on PointBroker.`,
            {
              parse_mode: "HTML",
              reply_markup: escrowUserNotFoundKeyboard().reply_markup,
            },
          );
        }
        if (seller.status === "banned") {
          return ctx.reply(
            "🚫 <b>Escrow Unavailable</b>\n\n" +
              "The user you are trying to trade with has been blocked from PointBroker.\n\n" +
              "You cannot create an escrow with this user. Please choose another trading partner.",
            {
              parse_mode: "HTML",
              ...Markup.inlineKeyboard([
                [Markup.button.callback("🤝 Deal Menu", "ESCROW_PANEL")],
              ]),
            },
          );
        }

        if (Number(seller.telegramId) === Number(ctx.from.id)) {
          return ctx.reply(
            "<b>You cannot create a deal with yourself.</b> Please enter another username.",
          );
        }

        const [completedDeals, ratingSummary] = await Promise.all([
          EscrowRepository.countCompletedDeals(seller.id),
          EscrowRatingRepository.getSummary(seller.id),
        ]);

        setEscrowState(ctx.from.id, {
          ...state,
          step: "SEARCH_RESULT",
          seller,
        });

        const displayName =
          [seller.firstName, seller.lastName].filter(Boolean).join(" ") ||
          "PointBrokerBot User";

        const averageRating = Number(ratingSummary.average).toFixed(1);

        return ctx.reply(
          `👤 <b>User Found</b>\n\n` +
            `<b>Name:</b> ${displayName}\n` +
            `<b>Username:</b> @${seller.username}\n\n` +
            `📊 <b>Trading Stats</b>\n` +
            `<b>Completed Deals:</b> ${completedDeals}\n` +
            `<b>Rating:</b> ${averageRating}/5 ⭐\n` +
            `<b>Reviews:</b> ${ratingSummary.total}\n\n` +
            `Would you like to create an escrow deal with this user?`,
          {
            parse_mode: "HTML",
            reply_markup: escrowUserResultKeyboard().reply_markup,
          },
        );
      }

      if (state.step === "SELLER") {
        const sellerUsername = ctx.message.text.trim();

        if (!/^@[a-zA-Z0-9_]{5,32}$/.test(sellerUsername)) {
          return ctx.reply(
            "❌ Please enter a valid Telegram username, including @. Example: @username001",
          );
        }

        const username = sellerUsername.slice(1);
        const seller = await UserRepository.findByUsername(username);

        if (seller.status === "banned") {
          return ctx.reply(
            "🚫 <b>Escrow Unavailable</b>\n\n" +
              "The user you are trying to trade with has been blocked from PointBroker.\n\n" +
              "You cannot create an escrow with this user. Please choose another trading partner.",
            {
              parse_mode: "HTML",
              ...Markup.inlineKeyboard([
                [Markup.button.callback("🤝 Deal Menu", "ESCROW_PANEL")],
              ]),
            },
          );
        }

        if (!seller) {
          return ctx.reply(
            `❌ <b>User not found!</b>\n\nUser with username "${sellerUsername}" does not exist on PointBroker.`,
            {
              parse_mode: "HTML",
              reply_markup: escrowUserNotFoundKeyboard().reply_markup,
            },
          );
        }

        if (String(seller.telegramId) === String(ctx.from.id)) {
          return ctx.reply(
            "❌ You cannot create a deal with yourself. Please enter another username.",
          );
        }

        setEscrowState(ctx.from.id, {
          ...state,
          step: "AMOUNT",
          seller,
        });

        return ctx.reply("Enter the deal amount.", {
          reply_markup: {
            force_reply: true,
          },
        });
      }

      if (state.step === "AMOUNT") {
        const rawAmount = ctx.message.text;

        if (!/^\d+(\.\d{1,2})?$/.test(rawAmount)) {
          return ctx.reply(
            "❌ Please enter a valid amount, such as 20 or 20.50.",
          );
        }

        let amount;

        try {
          amount = toMinorUnits(rawAmount);
        } catch {
          return ctx.reply("❌ Please enter a valid positive amount.");
        }

        // Minimum escrow amount: $20.00
        if (amount < 2000) {
          return ctx.reply("❌ Minimum deal amount is $20.00.");
        }

        setEscrowState(ctx.from.id, {
          ...state,
          step: "TITLE",
          amount,
        });

        return ctx.reply("Enter the deal title.", {
          parse_mode: "HTML",
          reply_markup: {
            force_reply: true,
          },
        });
      }
      if (state.step === "TITLE") {
        setEscrowState(ctx.from.id, {
          ...state,
          step: "DESCRIPTION",
          title: ctx.message.text.trim(),
        });

        return ctx.reply("Enter a description.", {
          parse_mode: "HTML",
          reply_markup: {
            force_reply: true,
          },
        });
      }

      if (state.step === "DESCRIPTION") {
        setEscrowState(ctx.from.id, {
          ...state,
          step: "CONFIRM",
          description: ctx.message.text.trim(),
        });

        return sendEscrowConfirmation(ctx);
      }
    }

    const dispute = getDisputeState(ctx.from.id);

    if (dispute) {
      if (dispute.step === "REASON") {
        const escrow = await EscrowService.openDispute(
          dispute.escrowId,

          ctx.from.id,

          ctx.message.text,
        );

        const details = await EscrowService.getEscrow(escrow.id);
        if (details.sellerTelegramId !== ctx.from.id) {
          await ctx.telegram.sendMessage(
            details.sellerTelegramId,

            `⚖️ <b>Dispute Opened</b>

A dispute has been opened for this deal.

Funds remain locked while the case is reviewed.`,

            {
              parse_mode: "HTML",
              reply_markup: viewEscrowKeyboard(details.id).reply_markup,
            },
          );
        }
        if (details.buyerTelegramId !== ctx.from.id) {
          await ctx.telegram.sendMessage(
            details.buyerTelegramId,

            `⚖️ <b>Dispute Opened</b>

The deal is now under dispute.

An administrator will review the case.`,

            {
              parse_mode: "HTML",
              reply_markup: viewEscrowKeyboard(details.id).reply_markup,
            },
          );
        }
        const admins = await UserRepository.findAdmins();

        for (const admin of admins) {
          await ctx.telegram.sendMessage(
            admin.telegramId,
            `🚨 <b>New Deal Dispute</b>

<code>${details.escrowNumber}</code>

<b>Buyer:</b> @${details.buyerUsername}
<b>Seller:</b> @${details.sellerUsername}

💰 $${formatMoney(fromMinorUnits(details.amount))}

<b>Reason:</b>
<blockquote>${details.disputeReason}</blockquote>`,
            {
              parse_mode: "HTML",
              reply_markup: Markup.inlineKeyboard([
                [
                  Markup.button.callback(
                    "⚖️ Review Dispute",
                    `VIEW_ESCROW:${details.id}`,
                  ),
                ],
              ]).reply_markup,
            },
          );
        }

        clearDisputeState(ctx.from.id);

        return ctx.reply(
          `✅ Your dispute has been submitted.

Our administrators have been notified.

Funds remain securely locked until a decision is made.`,
        );
      }
    }

    return next();
  });
}
