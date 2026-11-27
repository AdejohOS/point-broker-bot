export async function registerBotCommands(bot) {
  await bot.telegram.setMyCommands([
    {
      command: "start",
      description: "⏯️ Start bot",
    },
    {
      command: "menu",
      description: "🏠 Open main menu",
    },
    {
      command: "language",
      description: "🌐 Change language",
    },
  ]);
}
