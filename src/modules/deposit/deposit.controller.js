import { depositKeyboard } from "./deposit.keyboard.js";
import { translateDeposit } from "./deposit.translations.js";

export async function showDepositNetworks(ctx) {
  const language = ctx.state.user?.preferredLanguage || "en";

  await ctx.answerCbQuery();

  await ctx.reply(
    translateDeposit(language, "chooseNetwork"),
    depositKeyboard(),
  );
}
