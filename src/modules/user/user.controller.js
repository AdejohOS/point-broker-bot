import { UserService } from "./user.service.js";
import { mainKeyboard } from "../../bot/keyboards/main.keyboard.js";
import { welcomeMessage } from "../../content/welcome.js";
import { translate } from "../../content/translations.js";
import { languageKeyboard } from "../language/language.keyboard.js";
import { clearWithdrawalState } from "../withdrawal/withdrawal.state.js";

async function requireUsername(ctx) {
  if (ctx.from?.username) {
    return true;
  }

  await ctx.reply(
    "🚫 <b>Username Required</b>\n\n" +
      "You must set a Telegram username before accessing PointBroker.\n\n" +
      "<b>How to set your username:</b>\n" +
      "1. Open Telegram Settings.\n" +
      "2. Select Edit Profile.\n" +
      "3. Choose Username.\n" +
      "4. Create a username and return here.\n\n" +
      "After setting your username, press /start again.",
    {
      parse_mode: "HTML",
    },
  );

  return false;
}

export async function start(ctx) {
  clearWithdrawalState(ctx.from.id);

  if (!(await requireUsername(ctx))) return;

  const user = await UserService.registerTelegramUser(ctx.from);

  if (!user.languageSelected) {
    await ctx.reply(translate("en", "chooseLanguage"), languageKeyboard());
    return;
  }

  const language = user.preferredLanguage || "en";

  await ctx.reply(welcomeMessage(ctx.from.first_name, language), {
    parse_mode: "HTML",
    ...(await mainKeyboard(ctx.from.id, language)),
  });
}

export async function menu(ctx) {
  clearWithdrawalState(ctx.from.id);

  if (!(await requireUsername(ctx))) return;

  const user = await UserService.registerTelegramUser(ctx.from);
  const language = user.preferredLanguage || "en";

  await ctx.reply(welcomeMessage(ctx.from.first_name, language), {
    parse_mode: "HTML",
    ...(await mainKeyboard(ctx.from.id, language)),
  });
}
