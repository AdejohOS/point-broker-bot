import { Markup } from "telegraf";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { ORDER_STATUS } from "../../utils/references.js";
import { translateShop } from "../shop/shop.translations.js";

export function adminOrdersKeyboard() {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback("🟡 Pending", "ADMIN_ORDER_LIST:pending:1"),
      Markup.button.callback("⚙️ Processing", "ADMIN_ORDER_LIST:processing:1"),
    ],

    [
      Markup.button.callback("📨 Delivered", "ADMIN_ORDER_LIST:delivered:1"),
      Markup.button.callback("✅ Completed", "ADMIN_ORDER_LIST:completed:1"),
    ],

    [
      Markup.button.callback("💸 Refunded", "ADMIN_ORDER_LIST:refunded:1"),
      Markup.button.callback("⚖️ Disputed", "ADMIN_ORDER_LIST:disputed:1"),
    ],

    [Markup.button.callback("⬅ Shop", "ADMIN_PRODUCTS")],
  ]);
}

export function orderListKeyboard(status, page, totalPages, orders) {
  const buttons = [];

  for (const order of orders) {
    buttons.push([
      Markup.button.callback(
        `${order.orderNumber} • $${formatMoney(fromMinorUnits(order.amount))}`,

        `VIEW_ORDER:${order.id}`,
      ),
    ]);
  }

  const nav = [];

  if (page > 1) {
    nav.push(
      Markup.button.callback(
        "⬅ Previous",

        `ADMIN_ORDER_LIST:${status}:${page - 1}`,
      ),
    );
  }

  if (page < totalPages) {
    nav.push(
      Markup.button.callback(
        "Next ➡",

        `ADMIN_ORDER_LIST:${status}:${page + 1}`,
      ),
    );
  }

  if (nav.length) {
    buttons.push(nav);
  }

  buttons.push([
    Markup.button.callback(
      "🏠 Orders",

      "ADMIN_ORDERS",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function orderDetailsKeyboard(order) {
  const buttons = [];

  switch (order.status) {
    case ORDER_STATUS.PENDING:
      buttons.push([
        Markup.button.callback(
          "📦 Start Processing",
          `PROCESS_ORDER:${order.id}`,
        ),
      ]);

      buttons.push([
        Markup.button.callback("💸 Refund Buyer", `REFUND_ORDER:${order.id}`),
      ]);
      break;

    case ORDER_STATUS.PROCESSING:
      buttons.push([
        Markup.button.callback(
          "📨 Deliver Product to User",
          `DELIVER_ORDER:${order.id}`,
        ),
      ]);

      buttons.push([
        Markup.button.callback("💸 Refund Buyer", `REFUND_ORDER:${order.id}`),
      ]);
      break;
  }

  buttons.push([
    Markup.button.callback("⬅ Orders", `ADMIN_ORDER_LIST:${order.status}:1`),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function buyerDeliveredKeyboard(orderId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback("✅ Confirm Delivery", `CONFIRM_ORDER:${orderId}`)],
    [Markup.button.callback("⚖️ Report Problem", `DISPUTE_ORDER:${orderId}`)],
  ]);
}

export function buyerOrdersCategoriesKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        `📨 ${translateShop(language, "awaitingConfirmation")}`,
        "BUYER_ORDER_LIST:awaiting:1",
      ),
    ],
    [
      Markup.button.callback(
        `⚙️ ${translateShop(language, "processingOrders")}`,
        "BUYER_ORDER_LIST:processing:1",
      ),
    ],
    [
      Markup.button.callback(
        `✅ ${translateShop(language, "completedOrders")}`,
        "BUYER_ORDER_LIST:completed:1",
      ),
    ],
    [
      Markup.button.callback(
        `⬅️ ${translateShop(language, "backToShop")}`,
        "SHOP",
      ),
    ],
  ]);
}

export function buyerOrderListKeyboard(
  category,
  page,
  totalPages,
  orders,
  language = "en",
) {
  const buttons = [];

  for (const order of orders) {
    buttons.push([
      Markup.button.callback(
        `${order.orderNumber} • $${formatMoney(fromMinorUnits(order.amount))}`,
        `BUYER_VIEW_ORDER:${order.id}`,
      ),
    ]);
  }

  const nav = [];

  if (page > 1) {
    nav.push(
      Markup.button.callback(
        `⬅ ${translateShop(language, "previous")}`,
        `BUYER_ORDER_LIST:${category}:${page - 1}`,
      ),
    );
  }

  if (page < totalPages) {
    nav.push(
      Markup.button.callback(
        `${translateShop(language, "next")} ➡`,
        `BUYER_ORDER_LIST:${category}:${page + 1}`,
      ),
    );
  }

  if (nav.length) buttons.push(nav);

  buttons.push([
    Markup.button.callback(
      `⬅️ ${translateShop(language, "orderCategories")}`,
      "MY_ORDERS",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function buyerOrderDetailsKeyboard(order, language = "en") {
  const buttons = [];

  if (order.status === ORDER_STATUS.DELIVERED) {
    buttons.push([
      Markup.button.callback(
        `✅ ${translateShop(language, "confirmDelivery")}`,
        `CONFIRM_ORDER:${order.id}`,
      ),
    ]);

    buttons.push([
      Markup.button.callback(
        `⚖️ ${translateShop(language, "reportProblem")}`,
        `DISPUTE_ORDER:${order.id}`,
      ),
    ]);
  }

  buttons.push([
    Markup.button.callback(
      `⬅️ ${translateShop(language, "myOrders")}`,
      "MY_ORDERS",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}
