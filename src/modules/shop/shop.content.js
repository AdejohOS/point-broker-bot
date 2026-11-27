import { formatMoney, fromMinorUnits } from "../../utils/money.js";

export function shopCategoriesContent(categories) {
  let text = "<b>🛒 Point Broker Shop</b>\n\n";
  text += "Choose a category to explore our products.";

  if (!categories.length) {
    return "<b>🛒 Point Broker Shop</b>\n\nNo categories available yet.";
  }

  return text;
}

export function shopSubcategoriesContent(category, subcategories) {
  if (!subcategories.length) {
    return `<b>📂 ${category.name}</b>\n\nNo subcategories available yet.`;
  }

  return `<b>📂 ${category.name}</b>\n\nChoose a subcategory to view its products.`;
}

export function shopListContent(products, page, totalPages) {
  let text = "<b>🛒 Point Broker Shop</b>\n\n";

  if (!products.length) {
    return text + "No products available in this subcategory.";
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

export function shopProductContent(product) {
  return `<b>${product.title}</b>

💰 Price: $${formatMoney(fromMinorUnits(product.price))}
📦 Available: ${product.stock}
━━━━━━━━━━━━━━
${product.description}`;
}
