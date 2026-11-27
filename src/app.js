import { logger } from "./utils/logger.js";
import { pool } from "./database/db.js";
import { createBot } from "./bot/bot.js";
import { registerBotCommands } from "./bot/bot.commands.js";

async function bootstrap() {
  try {
    logger.info("Connecting to database...");
    await pool.query("SELECT NOW()");
    logger.info("Database connected");

    logger.info("Creating PointBrokerBot...");
    const bot = createBot();

    await registerBotCommands(bot);

    logger.info("Launching PointBrokerBot...");
    await bot.launch({
      dropPendingUpdates: true,
    });

    logger.info("PointBrokerBot started successfully");

    process.once("SIGINT", () => bot.stop("SIGINT"));
    process.once("SIGTERM", () => bot.stop("SIGTERM"));
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
}

bootstrap();
