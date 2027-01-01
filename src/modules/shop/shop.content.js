import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import { translateShop } from "./shop.translations.js";

export function shopWelcomeContent(language = "en") {
  return `🛍 <b>${translateShop(language, "shopWelcomeTitle")}</b>\n\n${translateShop(language, "shopWelcomeBody")}`;
}

export function shopCategoriesContent(categories, language = "en") {
  let text = `<b>🛒 ${translateShop(language, "shopTitle")}</b>\n\n`;
  text += translateShop(language, "chooseCategory");

  if (!categories.length) {
    return `<b>🛒 ${translateShop(language, "shopTitle")}</b>\n\n${translateShop(language, "noCategories")}`;
  }

  return text;
}

export function shopSubcategoriesContent(
  category,
  subcategories,
  language = "en",
) {
  if (!subcategories.length) {
    return `<b>📂 ${category.name}</b>\n\n${translateShop(language, "noSubcategories")}`;
  }

  return `<b>📂 ${category.name}</b>\n\n${translateShop(language, "chooseSubcategory")}`;
}

export function shopListContent(products, page, totalPages, language = "en") {
  let text = `<b>🛒 ${translateShop(language, "shopTitle")}</b>\n\n`;

  if (!products.length) {
    return text + translateShop(language, "noProducts");
  }

  //text += `Page ${page} of ${totalPages}\n\n`;

  //products.forEach((product, index) => {
  // text +=
  //   `${(page - 1) * 5 + index + 1}. <b>${product.title}</b>\n` +
  //   `💰 Price: $${formatMoney(fromMinorUnits(product.price))}\n` +
  //   `📦 Stock: ${product.stock}\n\n`;
  //});

  return text;
}

export function shopProductContent(product, language = "en") {
  return `<b>${product.title}</b>

💰 ${translateShop(language, "price")}: $${formatMoney(fromMinorUnits(product.price))}
📦 ${translateShop(language, "available")}: ${product.stock}
━━━━━━━━━━━━━━
${product.description}`;
}
