import { Markup } from "telegraf";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateShop } from "./shop.translations.js";

export function shopMainKeyboard(language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        translateShop(language, "searchProducts"),
        "SHOP_CATEGORIES",
      ),
    ],
    [
      Markup.button.callback(
        `📦 ${translateShop(language, "myOrders")}`,
        "MY_ORDERS",
      ),
    ],
    [
      Markup.button.callback(
        `🏠 ${translateShop(language, "mainMenu")}`,
        "MAIN_MENU",
      ),
    ],
  ]);
}
export function shopCategoriesKeyboard(categories, language = "en") {
  return Markup.inlineKeyboard([
    ...categories.map((category) => [
      Markup.button.callback(category.name, `SHOP_CATEGORY:${category.id}`),
    ]),
    [
      Markup.button.callback(
        `🛍 ${translateShop(language, "shopMenu")}`,
        "SHOP",
      ),
    ],
  ]);
}
export function shopSubcategoriesKeyboard(
  subcategories,
  categoryId,
  language = "en",
) {
  return Markup.inlineKeyboard([
    ...subcategories.map((subcategory) => [
      Markup.button.callback(
        subcategory.name,
        `SHOP_SUBCATEGORY:${subcategory.id}`,
      ),
    ]),
    [
      Markup.button.callback(
        `⬅️ ${translateShop(language, "backCategories")}`,
        "SHOP",
      ),
    ],
  ]);
}

export function shopListKeyboard(
  page,
  totalPages,
  products,
  subcategoryId,
  language = "en",
) {
  const buttons = [];

  for (const product of products) {
    buttons.push([
      Markup.button.callback(
        `${product.title} • $${formatMoney(fromMinorUnits(product.price))}`,
        `SHOP_PRODUCT:${product.id}`,
      ),
    ]);
  }

  const nav = [];

  if (page > 1) {
    nav.push(
      Markup.button.callback(
        `⬅ ${translateShop(language, "previous")}`,
        `SHOP_PRODUCTS:${subcategoryId}:${page - 1}`,
      ),
    );
  }

  if (page < totalPages) {
    nav.push(
      Markup.button.callback(
        `${translateShop(language, "next")} ➡`,
        `SHOP_PRODUCTS:${subcategoryId}:${page + 1}`,
      ),
    );
  }

  if (nav.length) {
    buttons.push(nav);
  }

  buttons.push([
    Markup.button.callback(
      `⬅️ ${translateShop(language, "backSubcategories")}`,
      `SHOP_SUBCATEGORY_BACK:${subcategoryId}`,
    ),
  ]);

  buttons.push([
    Markup.button.callback(
      `🏠 ${translateShop(language, "mainMenu")}`,
      "MAIN_MENU",
    ),
  ]);

  return Markup.inlineKeyboard(buttons);
}

export function shopProductKeyboard(product, language = "en") {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(
        `🛒 ${translateShop(language, "buyNow")}`,
        `BUY_PRODUCT:${product.id}`,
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
