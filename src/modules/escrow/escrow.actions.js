import {
  setEscrowState,
  getEscrowState,
  clearEscrowState,
} from "./escrow.state.js";
import { escrowKeyboard, escrowUserResultKeyboard } from "./escrow.keyboard.js";
import { UserRepository } from "../user/user.repository.js";
import { EscrowService } from "./escrow.service.js";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { pendingEscrowsContent } from "./escrow.content.js";
import { pendingEscrowsKeyboard } from "./escrow.keyboard.js";
import { escrowDetailsContent } from "./escrow.content.js";
import { escrowDetailsKeyboard } from "./escrow.keyboard.js";
import { viewEscrowKeyboard } from "./escrow.keyboard.js";
import { escrowListContent } from "./escrow.content.js";
import { escrowListKeyboard } from "./escrow.keyboard.js";
import { escrowHistoryKeyboard } from "./escrow.keyboard.js";
import { escrowHistoryContent } from "./escrow.content.js";
import { setDisputeState } from "./escrow.dispute.state.js";
import { Markup } from "telegraf";
import { isAdmin } from "../../config/admin.js";
import { ESCROW_STATUS } from "../../utils/references.js";
import { adminEscrowKeyboard } from "../admin/admin.dispute.keyboard.js";

import { EscrowRepository } from "./escrow.repository.js";
import { EscrowRatingRepository } from "./escrow.rating.repository.js";
import { EscrowRatingService } from "./escrow.rating.service.js";
import { escrowRatingKeyboard, rateEscrowButton } from "./escrow.keyboard.js";
import { translateEscrow } from "./escrow.translations.js";

const languageFor = (ctx) => ctx.state.user?.preferredLanguage || "en";
const translate = (ctx, key, variables) =>
  translateEscrow(languageFor(ctx), key, variables);

const errorTranslationKeys = new Map([
  ["User account not found.", "accountNotFound"],
  ["You cannot create an escrow with yourself.", "noSelfDeal"],
  ["Deal not found.", "escrowNotFound"],
  ["Deals not found.", "escrowNotFound"],
  ["Escrow not found.", "escrowNotFound"],
  ["You can only rate a completed escrow.", "ratingCompletedOnly"],
  ["You did not participate in this escrow.", "ratingNotParticipant"],
  ["You have already rated this escrow.", "alreadyRated"],
  [
    "🚫 Your account has been blocked. You cannot create escrow deals.",
    "escrowUnavailable",
  ],
  [
    "🚫 This user has been blocked from PointBroker. You cannot create an escrow with this user. Please choose another trading partner.",
    "escrowUnavailable",
  ],
]);

function errorMessage(ctx, error) {
  const message = error instanceof Error ? error.message : String(error || "");
  const key = errorTranslationKeys.get(message);

  return key ? translate(ctx, key) : message || translate(ctx, "error");
}

async function languageForTelegramId(telegramId) {
  const user = await UserRepository.findByTelegramId(telegramId);
  return user?.preferredLanguage || "en";
}

export function registerEscrowActions(bot) {
  bot.action("ESCROW_PANEL", async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    await ctx.editMessageText(translate(ctx, "menu"), {
      parse_mode: "Markdown",

      reply_markup: escrowKeyboard(language).reply_markup,
    });
  });

  bot.action("CREATE_ESCROW", async (ctx) => {
    await ctx.answerCbQuery();

    setEscrowState(ctx.from.id, {
      step: "SELLER",
    });

    console.log("SET ESCROW:", ctx.from.id, getEscrowState(ctx.from.id));

    await ctx.reply(`🔎 ${translate(ctx, "enterSeller")}`, {
      reply_markup: {
        force_reply: true,
      },
    });
  });

  // Start searching for a registered PointBrokerBot user.
  bot.action("SEARCH_ESCROW_USER", async (ctx) => {
    await ctx.answerCbQuery();

    setEscrowState(ctx.from.id, {
      step: "SEARCH_USER",
    });

    await ctx.reply(`🔎 ${translate(ctx, "enterSeller")}`, {
      reply_markup: {
        force_reply: true,
      },
    });
  });

  // Select the user found by the search.
  bot.action("SELECT_ESCROW_SELLER", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getEscrowState(ctx.from.id);

    if (!state || state.step !== "SEARCH_RESULT" || !state.seller) {
      return ctx.reply(translate(ctx, "sessionExpired"));
    }

    // Fetch the latest seller record
    const seller = await UserRepository.findById(state.seller.id);

    if (!seller) {
      return ctx.reply(
        translate(ctx, "userNotFound", {
          username: state.seller.username || "",
        }),
      );
    }

    if (seller.status === "banned") {
      clearEscrowState(ctx.from.id);

      return ctx.reply(translate(ctx, "escrowUnavailable"), {
        parse_mode: "HTML",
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

    await ctx.reply(
      `${translate(ctx, "createWithUser")} @${seller.username}.\n\n${translate(ctx, "amount")}`,
      {
        reply_markup: {
          force_reply: true,
        },
      },
    );
  });

  // Cancel the search.
  bot.action("CANCEL_ESCROW_SEARCH", async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    clearEscrowState(ctx.from.id);

    await ctx.editMessageText(translate(ctx, "creationCancelled"), {
      reply_markup: escrowKeyboard(language).reply_markup,
    });
  });

  bot.action("CONFIRM_ESCROW", async (ctx) => {
    await ctx.answerCbQuery();

    const state = getEscrowState(ctx.from.id);
    const language = languageFor(ctx);

    if (!state || !state.seller) {
      return ctx.reply(translate(ctx, "sessionExpired"));
    }

    try {
      const buyer = await UserRepository.findByTelegramId(ctx.from.id);
      const seller = await UserRepository.findById(state.seller.id);

      if (!buyer) {
        return ctx.reply(translate(ctx, "accountNotFound"));
      }

      if (buyer.status === "banned") {
        clearEscrowState(ctx.from.id);
        return ctx.reply(translate(ctx, "escrowUnavailable"));
      }

      if (!seller || seller.status === "banned") {
        clearEscrowState(ctx.from.id);

        return ctx.reply(translate(ctx, "escrowUnavailable"), {
          parse_mode: "HTML",
        });
      }

      if (String(seller.telegramId) === String(ctx.from.id)) {
        return ctx.reply(translate(ctx, "noSelfDeal"));
      }

      const escrow = await EscrowService.create({
        buyerId: buyer.id,
        sellerId: seller.id,
        amount: state.amount,
        title: state.title,
        description: state.description,
      });

      clearEscrowState(ctx.from.id);

      await ctx.editMessageText(
        `<b>${translate(ctx, "createSuccess")}</b>

<b>${translate(ctx, "escrowNumber")}</b>
<code>${escrow.escrowNumber}</code>

<b>${translate(ctx, "status")}</b>
<b>${translate(ctx, "pending")}</b>

${translate(ctx, "fundsLocked")}

${translate(ctx, "waitingSeller")}`,
        {
          parse_mode: "HTML",
          reply_markup: escrowKeyboard(language).reply_markup,
        },
      );

      const details = await EscrowService.getEscrow(escrow.id);

      const sellerLanguage = await languageForTelegramId(
        details.sellerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.sellerTelegramId,
        `<b>${translateEscrow(sellerLanguage, "newRequest")}</b>

<b>${translateEscrow(sellerLanguage, "escrowNumber")}</b>
<code>${details.escrowNumber}</code>

📨 <b>${translateEscrow(sellerLanguage, "buyer")}</b> @${details.buyerUsername}
💰 <b>${translateEscrow(sellerLanguage, "amount")}</b> <b>$${formatMoney(fromMinorUnits(details.amount))}</b>
<b>${translateEscrow(sellerLanguage, "item")}</b> ${details.title}

<b>${translateEscrow(sellerLanguage, "description")}</b>
<blockquote>${details.description}</blockquote>

${translateEscrow(sellerLanguage, "fundsSecured")}

${translateEscrow(sellerLanguage, "reviewRequest")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, sellerLanguage)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(errorMessage(ctx, error));
    }
  });

  bot.action("CANCEL_ESCROW", async (ctx) => {
    await ctx.answerCbQuery();

    clearEscrowState(ctx.from.id);

    await ctx.editMessageText(translate(ctx, "creationCancelled"));
  });

  bot.action(/^CANCEL_PENDING_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    try {
      const escrow = await EscrowService.cancelPending(
        ctx.match[1],
        ctx.from.id,
      );

      const details = await EscrowService.getEscrow(escrow.id);

      await ctx.editMessageText(
        `<b>${translate(ctx, "escrowCancelled")}</b>

${translate(ctx, "fundsRefunded")}`,
        {
          parse_mode: "HTML",
        },
      );

      // Notify seller if possible
      try {
        const sellerLanguage = await languageForTelegramId(
          details.sellerTelegramId,
        );
        await ctx.telegram.sendMessage(
          details.sellerTelegramId,
          `<b>${translateEscrow(sellerLanguage, "escrowCancelled")}</b>

${translateEscrow(sellerLanguage, "buyerCancelled")}`,
          {
            parse_mode: "HTML",
            reply_markup: viewEscrowKeyboard(details.id, sellerLanguage)
              .reply_markup,
          },
        );
      } catch (err) {
        console.error(
          `Failed to notify seller (${details.sellerTelegramId}):`,
          err.description || err.message,
        );
      }
    } catch (error) {
      console.error(error);
      await ctx.reply(errorMessage(ctx, error));
    }
  });

  bot.action(/^ACCEPT_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const escrowId = ctx.match[1];

      const seller = await UserRepository.findByTelegramId(ctx.from.id);
      const language = languageFor(ctx);

      const escrow = await EscrowService.acceptEscrow(escrowId, seller.id);

      const details = await EscrowService.getEscrow(escrow.id);

      await ctx.editMessageText(escrowDetailsContent(details, language), {
        parse_mode: "HTML",
        reply_markup: escrowDetailsKeyboard(details, ctx.from.id, language)
          .reply_markup,
      });

      const buyerLanguage = await languageForTelegramId(
        details.buyerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.buyerTelegramId,
        `<b>${translateEscrow(buyerLanguage, "escrowAccepted")}</b>

${translateEscrow(buyerLanguage, "sellerAccepted")}

${translateEscrow(buyerLanguage, "escrowActive")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, buyerLanguage)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(errorMessage(ctx, error));
    }
  });
  bot.action(/^REJECT_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const language = languageFor(ctx);
      const seller = await UserRepository.findByTelegramId(ctx.from.id);

      const escrow = await EscrowService.reject(ctx.match[1], seller.id);

      const details = await EscrowService.getEscrow(escrow.id);

      await ctx.editMessageText(escrowDetailsContent(details, language), {
        parse_mode: "HTML",
        reply_markup: escrowDetailsKeyboard(details, ctx.from.id, language)
          .reply_markup,
      });

      const buyerLanguage = await languageForTelegramId(
        details.buyerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.buyerTelegramId,
        `<b>${translateEscrow(buyerLanguage, "escrowRejected")}</b>

${translateEscrow(buyerLanguage, "sellerDeclined")}

${translateEscrow(buyerLanguage, "fundsRefunded")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, buyerLanguage)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(errorMessage(ctx, error));
    }
  });
  bot.action("ESCROW_PENDING", async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    const escrows = await EscrowService.getPending(ctx.from.id);
    const user = await UserRepository.findByTelegramId(ctx.from.id);

    await ctx.editMessageText(
      pendingEscrowsContent(escrows, user.id, language),
      {
        parse_mode: "HTML",

        reply_markup: pendingEscrowsKeyboard(escrows, language).reply_markup,
      },
    );
  });

  bot.action(/^VIEW_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    const escrowId = ctx.match[1];

    const escrow = await EscrowService.getEscrow(escrowId);

    if (!escrow) {
      return ctx.reply(translate(ctx, "escrowNotFound"));
    }

    let keyboard;

    if (isAdmin(ctx.from.id) && escrow.status === ESCROW_STATUS.DISPUTED) {
      keyboard = adminEscrowKeyboard(escrow, language);
    } else {
      keyboard = escrowDetailsKeyboard(escrow, ctx.from.id, language);
    }

    await ctx.editMessageText(escrowDetailsContent(escrow, language), {
      parse_mode: "HTML",
      reply_markup: keyboard.reply_markup,
    });
  });

  bot.action(
    /^DELIVER_ESCROW:(.+)$/,

    async (ctx) => {
      await ctx.answerCbQuery();

      try {
        const language = languageFor(ctx);
        const escrow = await EscrowService.deliver(ctx.match[1], ctx.from.id);

        const details = await EscrowService.getEscrow(escrow.id);
        const buyerLanguage = await languageForTelegramId(
          details.buyerTelegramId,
        );

        await ctx.telegram.sendMessage(
          details.buyerTelegramId,

          `<b>${translateEscrow(buyerLanguage, "itemDelivered")}</b>

${translateEscrow(buyerLanguage, "sellerDelivered")}

${translateEscrow(buyerLanguage, "inspectItem")}`,

          {
            parse_mode: "HTML",

            reply_markup: viewEscrowKeyboard(details.id, buyerLanguage)
              .reply_markup,
          },
        );

        await ctx.editMessageText(escrowDetailsContent(details, language), {
          parse_mode: "HTML",
          reply_markup: escrowDetailsKeyboard(details, ctx.from.id, language)
            .reply_markup,
        });
      } catch (error) {
        console.error(error);

        await ctx.reply(errorMessage(ctx, error));
      }
    },
  );

  bot.action(/^RELEASE_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const language = languageFor(ctx);
      const escrow = await EscrowService.release(ctx.match[1], ctx.from.id);

      const details = await EscrowService.getEscrow(escrow.id);

      // Notify the buyer
      await ctx.editMessageText(
        `<b>${translate(ctx, "paymentReleased")}</b>

${translate(ctx, "sellerPaid")}

${translate(ctx, "escrowCompleted")}`,
        {
          parse_mode: "HTML",
          reply_markup: Markup.inlineKeyboard([
            [rateEscrowButton(escrow.id, translate(ctx, "rateSeller"))],
            [
              Markup.button.callback(
                translate(ctx, "completedEscrows"),
                "ESCROW_COMPLETED",
              ),
            ],
          ]).reply_markup,
        },
      );

      // Notify the seller
      const sellerLanguage = await languageForTelegramId(
        details.sellerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.sellerTelegramId,
        `<b>${translateEscrow(sellerLanguage, "paymentReleased")}</b>

${translateEscrow(sellerLanguage, "buyerReleased")}

💰 <b>$${formatMoney(fromMinorUnits(details.amount))}</b>

${translateEscrow(sellerLanguage, "creditedWallet")}

${translateEscrow(sellerLanguage, "rateBuyerPrompt")}`,
        {
          parse_mode: "HTML",
          reply_markup: Markup.inlineKeyboard([
            [
              rateEscrowButton(
                details.id,
                translateEscrow(sellerLanguage, "rateBuyer"),
              ),
            ],
            [
              Markup.button.callback(
                translateEscrow(sellerLanguage, "completedEscrows"),
                "ESCROW_COMPLETED",
              ),
            ],
          ]).reply_markup,
        },
      );
    } catch (error) {
      console.error("Failed to release escrow:", error);

      await ctx.reply(errorMessage(ctx, error));
    }
  });

  bot.action(/^ESCROW_LIST:(.+):(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    const status = ctx.match[1];

    const page = Number(ctx.match[2]);

    const data = await EscrowService.listByStatus(ctx.from.id, status, page);

    const totalPages = Math.ceil(data.total / data.limit);

    await ctx.editMessageText(
      escrowListContent(
        status,
        data.escrows,
        data.page,
        data.total,
        data.limit,
        language,
      ),
      {
        parse_mode: "HTML",

        reply_markup: escrowListKeyboard(
          status,
          data.page,
          totalPages,
          data.escrows,
          language,
        ).reply_markup,
      },
    );
  });
  bot.action(/^ESCROW_ACTIVE:(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const language = languageFor(ctx);

    const page = Number(ctx.match[1]);

    const data = await EscrowService.getActive(ctx.from.id, page);

    const totalPages = Math.ceil(data.total / data.limit);

    await ctx.editMessageText(
      escrowListContent(
        "active",
        data.escrows,
        data.page,
        data.total,
        data.limit,
        language,
      ),
      {
        parse_mode: "HTML",
        reply_markup: escrowListKeyboard(
          "active",
          data.page,
          totalPages,
          data.escrows,
          language,
        ).reply_markup,
      },
    );
  });
  bot.action(
    "ESCROW_HISTORY",

    async (ctx) => {
      await ctx.answerCbQuery();
      const language = languageFor(ctx);

      const summary = await EscrowService.getHistorySummary(ctx.from.id);

      await ctx.editMessageText(
        escrowHistoryContent(summary, language),

        {
          parse_mode: "HTML",

          reply_markup: escrowHistoryKeyboard(language).reply_markup,
        },
      );
    },
  );

  bot.action(/^DISPUTE_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    setDisputeState(ctx.from.id, {
      escrowId: ctx.match[1],
      step: "REASON",
    });

    await ctx.reply(
      `<b>${translate(ctx, "disputeTitle")}</b>

${translate(ctx, "disputeReason")}

${translate(ctx, "disputeExamples")}

${translate(ctx, "disputeSellerNotDelivered")}
${translate(ctx, "disputeNotDelivered")}
${translate(ctx, "disputeWrongItem")}
${translate(ctx, "disputeDamaged")}
${translate(ctx, "disputeAgreement")}`,
      {
        parse_mode: "HTML",
        reply_markup: {
          force_reply: true,
        },
      },
    );
  });

  bot.action(/^ADMIN_RELEASE_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const details = await EscrowService.adminRelease(
        ctx.match[1],
        ctx.from.id,
      );

      await ctx.editMessageText(
        `<b>${translate(ctx, "disputeResolved")}</b>

${translate(ctx, "fundsReleasedSeller")}`,
        {
          parse_mode: "HTML",
        },
      );

      const buyerLanguage = await languageForTelegramId(
        details.buyerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.buyerTelegramId,
        `<b>${translateEscrow(buyerLanguage, "disputeResolved")}</b>

${translateEscrow(buyerLanguage, "disputeReviewed")}

${translateEscrow(buyerLanguage, "fundsReleasedSeller")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, buyerLanguage)
            .reply_markup,
        },
      );

      const sellerLanguage = await languageForTelegramId(
        details.sellerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.sellerTelegramId,
        `<b>${translateEscrow(sellerLanguage, "disputeResolved")}</b>

${translateEscrow(sellerLanguage, "adminRuledSeller")}

${translateEscrow(sellerLanguage, "escrowFundsCredited")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, sellerLanguage)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(errorMessage(ctx, error));
    }
  });
  bot.action(/^ADMIN_REFUND_ESCROW:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const details = await EscrowService.adminRefund(
        ctx.match[1],
        ctx.from.id,
      );

      await ctx.editMessageText(
        `<b>${translate(ctx, "disputeResolved")}</b>

${translate(ctx, "buyerRefunded")}`,
        {
          parse_mode: "HTML",
        },
      );

      const buyerLanguage = await languageForTelegramId(
        details.buyerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.buyerTelegramId,
        `<b>${translateEscrow(buyerLanguage, "disputeResolved")}</b>

${translateEscrow(buyerLanguage, "adminRuledSeller")}

${translateEscrow(buyerLanguage, "refundWallet")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, buyerLanguage)
            .reply_markup,
        },
      );

      const sellerLanguage = await languageForTelegramId(
        details.sellerTelegramId,
      );
      await ctx.telegram.sendMessage(
        details.sellerTelegramId,
        `<b>${translateEscrow(sellerLanguage, "disputeResolved")}</b>

${translateEscrow(sellerLanguage, "adminRuledBuyer")}

${translateEscrow(sellerLanguage, "escrowRefunded")}`,
        {
          parse_mode: "HTML",
          reply_markup: viewEscrowKeyboard(details.id, sellerLanguage)
            .reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply(errorMessage(ctx, error));
    }
  });

  bot.action(/^RATE_ESCROW:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const escrow = await EscrowRepository.findById(ctx.match[1]);

      if (!escrow) {
        return ctx.reply(translate(ctx, "escrowNotFound"));
      }

      if (escrow.status !== ESCROW_STATUS.COMPLETED) {
        return ctx.reply(translate(ctx, "ratingCompletedOnly"));
      }

      const user = await UserRepository.findByTelegramId(ctx.from.id);

      if (!user) {
        return ctx.reply(translate(ctx, "accountNotFound"));
      }

      let reviewedUserId;

      if (escrow.buyerId === user.id) {
        reviewedUserId = escrow.sellerId;
      } else if (escrow.sellerId === user.id) {
        reviewedUserId = escrow.buyerId;
      } else {
        return ctx.reply(translate(ctx, "ratingNotParticipant"));
      }

      const existing = await EscrowRatingRepository.findByEscrowAndReviewer(
        escrow.id,
        user.id,
      );

      if (existing) {
        return ctx.reply(translate(ctx, "alreadyRated"));
      }

      return ctx.reply(
        `${translate(ctx, "ratingTitle")}

${translate(ctx, "escrowNumber")}: <code>${escrow.escrowNumber}</code>

${translate(ctx, "ratingPrompt")}`,
        {
          parse_mode: "HTML",
          reply_markup: escrowRatingKeyboard(escrow.id).reply_markup,
        },
      );
    } catch (error) {
      console.error("Failed to open escrow rating:", error);
      return ctx.reply(errorMessage(ctx, error));
    }
  });

  bot.action(/^SUBMIT_ESCROW_RATING:([0-9a-f-]+):([1-5])$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const user = await UserRepository.findByTelegramId(ctx.from.id);

      if (!user) {
        return ctx.reply(translate(ctx, "accountNotFound"));
      }

      const [, escrowId, ratingValue] = ctx.match;

      await EscrowRatingService.submit({
        escrowId,
        reviewerId: user.id,
        rating: Number(ratingValue),
      });

      await ctx.editMessageText(
        `${translate(ctx, "ratingSubmitted")}

${translate(ctx, "ratingScore", { rating: ratingValue })}

${translate(ctx, "ratingThanks")}`,
        {
          parse_mode: "HTML",
          reply_markup: Markup.inlineKeyboard([
            [
              Markup.button.callback(
                translate(ctx, "backToMainMenu"),
                "MAIN_MENU",
              ),
            ],
          ]).reply_markup,
        },
      );
    } catch (error) {
      console.error("Failed to submit escrow rating:", error);

      await ctx.reply(errorMessage(ctx, error), {
        reply_markup: Markup.inlineKeyboard([
          [
            Markup.button.callback(
              translate(ctx, "backToMainMenu"),
              "MAIN_MENU",
            ),
          ],
        ]).reply_markup,
      });
    }
  });
}
