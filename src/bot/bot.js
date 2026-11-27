import { Telegraf } from "telegraf";

import { env } from "../config/env.js";
import { registerRoutes } from "./bot.routes.js";
import { syncTelegramUser } from "../modules/user/user.middleware.js";
import { translate } from "../content/translations.js";

export function createBot() {
  const bot = new Telegraf(env.BOT_TOKEN);

  bot.use(syncTelegramUser);

  bot.catch((error, ctx) => {
    console.error("Bot Error:", error);

    if (ctx?.reply) {
      const language = ctx.state?.user?.preferredLanguage || "en";
      ctx.reply(translate(language, "genericError"));
    }
  });

  registerRoutes(bot);

  return bot;
}
