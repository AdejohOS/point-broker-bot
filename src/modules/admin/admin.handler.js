import { isAdmin } from "../../config/admin.js";
import { AdminService } from "./admin.service.js";
import {
  setAdminState,
  getAdminState,
  clearAdminState,
} from "./admin.state.js";

import { networkKeyboard } from "./admin.keyboard.js";
import { sendConfirmation } from "./admin.helpers.js";

import { toMinorUnits } from "../../utils/money.js";
import { AddressRepository } from "../address/address.repository.js";
import { UserRepository } from "../user/user.repository.js";
import { AdminLookupRepository } from "../lookup/lookup.repository.js";
import { userDetailsContent } from "../lookup/lookup.content.js";
import { userDetailsKeyboard } from "../user/user.keyboard.js";
import { directMessageConfirmationKeyboard } from "../lookup/lookup.keyboard.js";

export function registerAdminHandler(bot) {
  bot.on("text", async (ctx, next) => {
    if (!isAdmin(ctx.from.id)) {
      return next();
    }

    const state = getAdminState(ctx.from.id);

    if (!state) {
      return next();
    }

    if (state.step === "SEARCH_USERNAME") {
      const username = ctx.message.text.trim();

      if (!username.startsWith("@") || username.length === 1) {
        return ctx.reply(
          "Please enter the user's full username, including @. Example: @username001",
        );
      }

      const user = await AdminService.findUser("username", username.slice(1));

      if (!user) {
        return ctx.reply("❌ User not found.");
      }

      setAdminState(ctx.from.id, {
        ...state,
        step: "ENTER_AMOUNT",

        user: {
          id: user.id,
          firstName: user.firstName,
          username: user.username,
          telegramId: user.telegramId,
        },
      });

      const actionText = state.action === "debit" ? "debit" : "credit";

      return ctx.reply(
        `✅ User Found

${user.firstName}
@${user.username ?? "No Username"}

Enter the amount to ${actionText}.`,
        {
          reply_markup: {
            force_reply: true,
          },
        },
      );
    }

    if (state.step === "SEARCH_ADDRESS") {
      const user = await AdminService.findUser(
        "address",
        ctx.message.text.trim(),
      );

      if (!user) {
        return ctx.reply("❌ Address not found.");
      }

      setAdminState(ctx.from.id, {
        ...state,
        step: "ENTER_AMOUNT",

        user: {
          id: user.id,
          firstName: user.firstName,
          username: user.username,
          telegramId: user.telegramId,
        },
      });

      const actionText = state.action === "debit" ? "debit" : "credit";
      return ctx.reply(
        `✅ User Found

${user.firstName}
@${user.username ?? "No Username"}

Enter the amount to ${actionText}.`,
        {
          reply_markup: {
            force_reply: true,
          },
        },
      );
    }

    if (state.step === "ENTER_AMOUNT") {
      const rawAmount = ctx.message.text.trim();

      let amount;

      try {
        amount = toMinorUnits(rawAmount);
      } catch {
        return ctx.reply(
          "❌ Enter a valid positive amount, e.g. 20, 20.50, or 100.75.",
        );
      }

      // Require a reason before showing the debit confirmation.
      if (state.action === "debit") {
        setAdminState(ctx.from.id, {
          ...state,
          amount,
          step: "ENTER_DEBIT_REASON",
          txHash: null,
          notes: null,
        });

        return ctx.reply(
          "Enter the reason for this debit (up to 1000 characters).",
          {
            reply_markup: {
              force_reply: true,
            },
          },
        );
      }

      // Credits must still select a deposit network.
      setAdminState(ctx.from.id, {
        ...state,
        amount,
        step: "ENTER_NETWORK",
        txHash: null,
        notes: null,
      });

      return ctx.reply("Select the network for this wallet credit:", {
        reply_markup: networkKeyboard().reply_markup,
      });
    }

    if (state.step === "ENTER_DEBIT_REASON") {
      const notes = ctx.message.text.trim();

      if (!notes) {
        return ctx.reply(
          "A debit reason is required. Please enter the reason.",
        );
      }

      if (notes.length > 1000) {
        return ctx.reply("The debit reason must be 1000 characters or fewer.");
      }

      setAdminState(ctx.from.id, {
        ...state,
        notes,
        step: "CONFIRM",
      });

      return sendConfirmation(ctx);
    }

    if (state.step === "IMPORT_ADDRESSES") {
      const addresses = ctx.message.text
        .split(/\r?\n/)
        .map((a) => a.trim().replace(/,+$/, ""))
        .filter(Boolean);

      const uniqueAddresses = [...new Set(addresses)];

      const existing =
        await AddressRepository.findManyByAddress(uniqueAddresses);

      const existingSet = new Set(existing.map((a) => a.address));

      const values = [];

      let duplicates = 0;

      let invalid = 0;

      for (const address of addresses) {
        if (existingSet.has(address)) {
          duplicates++;
          continue;
        }
        if (
          state.network === "BTC" &&
          !/^(bc1|1|3)[a-zA-Z0-9]{20,}$/.test(address)
        ) {
          invalid++;
          continue;
        }
        if (state.network === "TRC20" && !/^T[a-zA-Z0-9]{33}$/.test(address)) {
          invalid++;
          continue;
        }

        values.push({
          network: state.network,
          address,
          status: "active",
        });

        clearAdminState(ctx.from.id);
      }

      if (values.length) {
        await AddressRepository.createMany(values);
      }

      return ctx.reply(
        `✅ Import Complete
━━━━━━━━━━━━━━

Network: ${state.network}
Imported: ${values.length}
Duplicates: ${duplicates}
Invalid: ${invalid}
Submitted: ${addresses.length}`,
      );
    }

    if (state.step === "LOOKUP_USERNAME") {
      const username = ctx.message.text.trim();

      if (!username.startsWith("@") || username.length === 1) {
        return ctx.reply(
          "Please enter the user's full username, including @. Example: @skilz071",
        );
      }

      const user = await UserRepository.findByUsername(username.slice(1));
      const profile = user
        ? await AdminLookupRepository.getUserProfile(user.id)
        : null;

      if (!user) {
        return ctx.reply("❌ User not found.");
      }

      setAdminState(ctx.from.id, {
        user: profile,
      });

      return ctx.reply(
        userDetailsContent(
          profile,
          ctx.state.user?.preferredLanguage || "en",
        ),
        {
          parse_mode: "HTML",
          reply_markup: userDetailsKeyboard(profile).reply_markup,
        },
      );
    }

    if (state.step === "LOOKUP_ADDRESS") {
      const walletAddress = ctx.message.text.trim();
      const address =
        await AddressRepository.findByWalletAddress(walletAddress);

      if (!address || !address.assignedUserId) {
        return ctx.reply("User not found for this address.");
      }

      const profile = await AdminLookupRepository.getUserProfile(
        address.assignedUserId,
      );

      if (!profile) {
        return ctx.reply("User not found for this address.");
      }

      setAdminState(ctx.from.id, {
        user: profile,
      });

      return ctx.reply(
        userDetailsContent(
          profile,
          ctx.state.user?.preferredLanguage || "en",
        ),
        {
          parse_mode: "HTML",
          reply_markup: userDetailsKeyboard(profile).reply_markup,
        },
      );
    }

    return next();
  });

  // Capture individual messages, including text and media
  bot.on("message", async (ctx, next) => {
    if (!ctx.from || !isAdmin(ctx.from.id)) {
      return next();
    }

    const state = getAdminState(ctx.from.id);

    if (
      !state ||
      state.action !== "direct_message" ||
      state.step !== "WAITING_FOR_DIRECT_MESSAGE"
    ) {
      return next();
    }

    const message = ctx.message;

    // Reject service messages and unsupported message types
    const supported =
      message.text ||
      message.photo ||
      message.video ||
      message.document ||
      message.audio ||
      message.voice ||
      message.video_note ||
      message.animation ||
      message.sticker;

    if (!supported) {
      return ctx.reply(
        "❌ Unsupported message type. Please send text, a photo, video, document, or another supported media type.",
      );
    }

    setAdminState(ctx.from.id, {
      ...state,
      step: "CONFIRMING_DIRECT_MESSAGE",
      sourceChatId: ctx.chat.id,
      sourceMessageId: message.message_id,
    });

    return ctx.reply(
      `✉️ Message Preview

Recipient: ${state.recipient.firstName}
Username: @${state.recipient.username ?? "Not set"}

Your message is shown above.

Do you want to send it to this user?`,
      directMessageConfirmationKeyboard(),
    );
  });
}
