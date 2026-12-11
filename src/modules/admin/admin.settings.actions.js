import { UserRepository } from "../user/user.repository.js";
import { AdminSettingsService } from "./admin.settings.service.js";
import { adminSupportSettingsKeyboard } from "./admin.settings.keyboard.js";
import { escapeHtml } from "../../utils/telegram.js";

const supportInputState = new Map();

async function isAuthorizedAdmin(telegramId) {
  const admins = await UserRepository.findAdmins();

  return admins.some(
    (admin) => String(admin.telegramId) === String(telegramId),
  );
}

async function showSupportSettings(ctx) {
  const settings = await AdminSettingsService.getSupportSettings();
  const communityLink = await AdminSettingsService.getCommunityLink();
  const channelLink = await AdminSettingsService.getChannelLink();

  const username = settings.username ?? "Not configured";

  const message = `<b>⚙️ Support Settings</b>

<b>Support Username:</b>
${escapeHtml(username)}

<b>Support Link:</b>
${escapeHtml(username !== "Not configured" ? `https://t.me/${username.replace(/^@/, "")}` : "Not configured")}

<b>Community Link:</b>
${escapeHtml(communityLink ?? "Not configured")}

<b>Channel Link:</b>
${escapeHtml(channelLink ?? "Not configured")}

Select what you want to change.`;

  return ctx.reply(message, {
    parse_mode: "HTML",
    ...adminSupportSettingsKeyboard(),
  });
}

export function registerAdminSettingsActions(bot) {
  bot.action("ADMIN_SUPPORT_SETTINGS", async (ctx) => {
    await ctx.answerCbQuery();

    if (!(await isAuthorizedAdmin(ctx.from.id))) {
      return ctx.reply("❌ You are not authorized to access this setting.");
    }

    return showSupportSettings(ctx);
  });

  const updatePrompts = {
    ADMIN_EDIT_SUPPORT_USERNAME: {
      state: "username",
      message:
        "Send the new support Telegram username.\n\nExample: Banky or @Banky",
    },

    ADMIN_EDIT_COMMUNITY_LINK: {
      state: "community",
      message:
        "Send the new Telegram community link.\n\nExample: https://t.me/+YourInviteCode",
    },

    ADMIN_EDIT_CHANNEL_LINK: {
      state: "channel",
      message:
        "Send the new Telegram channel link.\n\nExample: https://t.me/YourChannel",
    },
  };

  for (const [action, config] of Object.entries(updatePrompts)) {
    bot.action(action, async (ctx) => {
      await ctx.answerCbQuery();

      if (!(await isAuthorizedAdmin(ctx.from.id))) {
        return ctx.reply(
          "❌ You are not authorized to change support settings.",
        );
      }

      supportInputState.set(ctx.from.id, config.state);

      return ctx.reply(config.message, {
        reply_markup: {
          force_reply: true,
        },
      });
    });
  }

  bot.action("ADMIN_SUPPORT_BACK", async (ctx) => {
    await ctx.answerCbQuery();

    if (!(await isAuthorizedAdmin(ctx.from.id))) {
      return ctx.reply("❌ You are not authorized to access this setting.");
    }

    return showSupportSettings(ctx);
  });

  bot.action("ADMIN_SUPPORT_CANCEL", async (ctx) => {
    await ctx.answerCbQuery();

    supportInputState.delete(ctx.from.id);

    return ctx.reply("Support settings update cancelled.");
  });

  bot.on("text", async (ctx, next) => {
    if (ctx.chat.type !== "private") {
      return next();
    }

    const setting = supportInputState.get(ctx.from.id);

    if (!setting) {
      return next();
    }

    if (!(await isAuthorizedAdmin(ctx.from.id))) {
      supportInputState.delete(ctx.from.id);

      return ctx.reply("❌ You are not authorized to change support settings.");
    }

    const value = ctx.message.text.trim();

    try {
      let successMessage;

      if (setting === "username") {
        await AdminSettingsService.updateSupportUsername(value);
        successMessage =
          "✅ Support username and Contact Support link updated successfully.";
      } else if (setting === "community") {
        await AdminSettingsService.updateCommunityLink(value);
        successMessage = "✅ Community link updated successfully.";
      } else if (setting === "channel") {
        await AdminSettingsService.updateChannelLink(value);
        successMessage = "✅ Channel link updated successfully.";
      } else {
        supportInputState.delete(ctx.from.id);
        return next();
      }

      supportInputState.delete(ctx.from.id);

      await ctx.reply(successMessage);

      return showSupportSettings(ctx);
    } catch (error) {
      return ctx.reply(`❌ ${escapeHtml(error.message)}\n\nPlease try again.`, {
        parse_mode: "HTML",
      });
    }
  });
}
