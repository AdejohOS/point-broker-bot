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
import { translateEscrow } from "./escrow.translations.js";

const languageFor = (ctx) => ctx.state.user?.preferredLanguage || "en";
const translate = (ctx, key, variables) =>
  translateEscrow(languageFor(ctx), key, variables);

async function languageForTelegramId(telegramId) {
  const user = await UserRepository.findByTelegramId(telegramId);
  return user?.preferredLanguage || "en";
}

export function registerEscrowHandler(bot) {
  bot.on("text", async (ctx, next) => {
    if (ctx.chat.type !== "private") {
      return next();
    }
    const state = getEscrowState(ctx.from.id);

    if (state) {
      const language = languageFor(ctx);
      if (state.step === "SEARCH_USER") {
        const username = ctx.message.text.trim().replace(/^@/, "");

        if (!/^[a-zA-Z0-9_]{5,32}$/.test(username)) {
          return ctx.reply(translate(ctx, "validUsername"));
        }

        const seller = await UserRepository.findByUsername(username);
        if (!seller) {
          return ctx.reply(
            translate(ctx, "userNotFound", { username: `@${username}` }),
            {
              parse_mode: "HTML",
              reply_markup: escrowUserNotFoundKeyboard(language).reply_markup,
            },
          );
        }
        if (seller.status === "banned") {
          return ctx.reply(translate(ctx, "escrowUnavailable"), {
            parse_mode: "HTML",
            ...Markup.inlineKeyboard([
              [
                Markup.button.callback(
                  translate(ctx, "escrowMenu"),
                  "ESCROW_PANEL",
                ),
              ],
            ]),
          });
        }

        if (Number(seller.telegramId) === Number(ctx.from.id)) {
          return ctx.reply(translate(ctx, "noSelfDeal"));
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
          translate(ctx, "userSearchResult", {
            name: displayName,
            username: `@${seller.username}`,
            completedDeals,
            rating: averageRating,
            reviews: ratingSummary.total,
          }),
          {
            parse_mode: "HTML",
            reply_markup: escrowUserResultKeyboard(language).reply_markup,
          },
        );
      }

      if (state.step === "SELLER") {
        const sellerUsername = ctx.message.text.trim();

        if (!/^@[a-zA-Z0-9_]{5,32}$/.test(sellerUsername)) {
          return ctx.reply(translate(ctx, "validUsername"));
        }

        const username = sellerUsername.slice(1);
        const seller = await UserRepository.findByUsername(username);

        if (!seller) {
          return ctx.reply(
            translate(ctx, "userNotFound", { username: sellerUsername }),
            {
              parse_mode: "HTML",
              reply_markup: escrowUserNotFoundKeyboard(language).reply_markup,
            },
          );
        }

        if (seller.status === "banned") {
          return ctx.reply(translate(ctx, "escrowUnavailable"), {
            parse_mode: "HTML",
            ...Markup.inlineKeyboard([
              [
                Markup.button.callback(
                  translate(ctx, "escrowMenu"),
                  "ESCROW_PANEL",
                ),
              ],
            ]),
          });
        }

        if (String(seller.telegramId) === String(ctx.from.id)) {
          return ctx.reply(translate(ctx, "noSelfDeal"));
        }

        setEscrowState(ctx.from.id, {
          ...state,
          step: "AMOUNT",
          seller,
        });

        return ctx.reply(translate(ctx, "enterAmount"), {
          reply_markup: {
            force_reply: true,
          },
        });
      }

      if (state.step === "AMOUNT") {
        const rawAmount = ctx.message.text;

        if (!/^\d+(\.\d{1,2})?$/.test(rawAmount)) {
          return ctx.reply(translate(ctx, "invalidAmount"));
        }

        let amount;

        try {
          amount = toMinorUnits(rawAmount);
        } catch {
          return ctx.reply(translate(ctx, "positiveAmount"));
        }

        // Minimum escrow amount: $20.00
        if (amount < 2000) {
          return ctx.reply(translate(ctx, "minimumAmount"));
        }

        setEscrowState(ctx.from.id, {
          ...state,
          step: "TITLE",
          amount,
        });

        return ctx.reply(translate(ctx, "enterTitle"), {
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

        return ctx.reply(translate(ctx, "enterDescription"), {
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
        const language = languageFor(ctx);
        const escrow = await EscrowService.openDispute(
          dispute.escrowId,

          ctx.from.id,

          ctx.message.text,
        );

        const details = await EscrowService.getEscrow(escrow.id);
        if (details.sellerTelegramId !== ctx.from.id) {
          const sellerLanguage = await languageForTelegramId(
            details.sellerTelegramId,
          );
          await ctx.telegram.sendMessage(
            details.sellerTelegramId,

            `<b>${translateEscrow(sellerLanguage, "disputeOpened")}</b>

${translateEscrow(sellerLanguage, "disputeOpenedMessage")}

${translateEscrow(sellerLanguage, "fundsRemainLocked")}`,

            {
              parse_mode: "HTML",
              reply_markup: viewEscrowKeyboard(details.id, sellerLanguage)
                .reply_markup,
            },
          );
        }
        if (details.buyerTelegramId !== ctx.from.id) {
          const buyerLanguage = await languageForTelegramId(
            details.buyerTelegramId,
          );
          await ctx.telegram.sendMessage(
            details.buyerTelegramId,

            `<b>${translateEscrow(buyerLanguage, "disputeOpened")}</b>

${translateEscrow(buyerLanguage, "dealUnderDispute")}

${translateEscrow(buyerLanguage, "adminWillReview")}`,

            {
              parse_mode: "HTML",
              reply_markup: viewEscrowKeyboard(details.id, buyerLanguage)
                .reply_markup,
            },
          );
        }
        const admins = await UserRepository.findAdmins();

        for (const admin of admins) {
          const adminLanguage = admin.preferredLanguage || "en";
          await ctx.telegram.sendMessage(
            admin.telegramId,
            `<b>${translateEscrow(adminLanguage, "newDealDispute")}</b>

<code>${details.escrowNumber}</code>

<b>${translateEscrow(adminLanguage, "buyer")}:</b> @${details.buyerUsername}
<b>${translateEscrow(adminLanguage, "seller")}:</b> @${details.sellerUsername}

💰 $${formatMoney(fromMinorUnits(details.amount))}

<b>${translateEscrow(adminLanguage, "reason")}:</b>
<blockquote>${details.disputeReason}</blockquote>`,
            {
              parse_mode: "HTML",
              reply_markup: Markup.inlineKeyboard([
                [
                  Markup.button.callback(
                    translateEscrow(adminLanguage, "reviewDispute"),
                    `VIEW_ESCROW:${details.id}`,
                  ),
                ],
              ]).reply_markup,
            },
          );
        }

        clearDisputeState(ctx.from.id);

        return ctx.reply(
          `${translate(ctx, "disputeSubmitted")}

${translate(ctx, "adminsNotified")}

${translate(ctx, "fundsRemainLocked")}`,
        );
      }
    }

    return next();
  });
}
