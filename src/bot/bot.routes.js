import { loggerMiddleware } from "./middlewares/logger.middleware.js";

import { registerStartCommand } from "../modules/user/start.command.js";
import { registerNavigationAction } from "../modules/navigation/navigation.action.js";
import { registerLanguageCommand } from "../modules/language/language.action.js";
import { registerProfileAction } from "../modules/profile/profile.action.js";

import { registerDepositAction } from "../modules/deposit/deposit.actions.js";
import { registerDepositHandler } from "../modules/deposit/deposit.handler.js";
import { registerAdminAction } from "../modules/admin/admin.actions.js";
import { registerAdminHandler } from "../modules/admin/admin.handler.js";
import { registerWithdrawalActions } from "../modules/withdrawal/withdrawal.actions.js";
import { registerWithdrawalHandler } from "../modules/withdrawal/withdrawal.handler.js";

import { registerEscrowActions } from "../modules/escrow/escrow.actions.js";
import { registerEscrowHandler } from "../modules/escrow/escrow.handler.js";
import { registerProductActions } from "../modules/shop/product.actions.js";
import { registerProductHandler } from "../modules/shop/product.handler.js";
import { registerShopActions } from "../modules/shop/shop.actions.js";

import { registerOrderActions } from "../modules/order/order.actions.js";
import { registerAddressActions } from "../modules/address/address.actions.js";
import { registerSupportActions } from "../modules/support/support.actions.js";
import { registerAdminLookupActions } from "../modules/lookup/lookup.actions.js";
import { registerUserActions } from "../modules/user/user.action.js";

import { registerAdminSettingsActions } from "../modules/admin/admin.settings.actions.js";
import { registerTransactionsAction } from "../modules/transactions/transactions.actions.js";

import { registerBroadcastActions } from "../modules/broadcast/broadcast.actions.js";
import { registerBroadcastHandler } from "../modules/broadcast/broadcast.handler.js";

import { registerHelpActions } from "../modules/help/help.actions.js";

export async function registerRoutes(bot) {
  bot.use(loggerMiddleware);

  registerStartCommand(bot);
  registerNavigationAction(bot);
  registerSupportActions(bot);
  registerUserActions(bot);

  registerAdminSettingsActions(bot);

  registerLanguageCommand(bot);
  registerProfileAction(bot);

  registerDepositAction(bot);
  registerDepositHandler(bot);
  registerTransactionsAction(bot);

  registerAdminAction(bot);
  registerAdminHandler(bot);

  registerWithdrawalActions(bot);
  registerWithdrawalHandler(bot);

  registerEscrowActions(bot);
  registerEscrowHandler(bot);

  registerProductActions(bot);
  registerProductHandler(bot);

  registerShopActions(bot);

  registerOrderActions(bot);

  registerAddressActions(bot);

  registerAdminLookupActions(bot);

  registerBroadcastActions(bot);
  registerBroadcastHandler(bot);

  registerHelpActions(bot);
}
