import { Markup } from "telegraf";

export function categoriesKeyboard(
  categories,
  callbackPrefix = "SELECT_CATEGORY",
) {
  return Markup.inlineKeyboard([
    ...categories.map((category) => [
      Markup.button.callback(category.name, `${callbackPrefix}:${category.id}`),
    ]),
    [Markup.button.callback("❌ Cancel", "CANCEL_PRODUCT")],
  ]);
}

export function subcategoriesKeyboard(
  subcategories,
  callbackPrefix = "SELECT_SUBCATEGORY",
  backCallback = "ADD_PRODUCT",
) {
  return Markup.inlineKeyboard([
    ...subcategories.map((subcategory) => [
      Markup.button.callback(
        subcategory.name,
        `${callbackPrefix}:${subcategory.id}`,
      ),
    ]),
    [Markup.button.callback("⬅️ Back", backCallback)],
    [Markup.button.callback("❌ Cancel", "CANCEL_PRODUCT")],
  ]);
}

export function deleteCategoriesKeyboard(categories) {
  return Markup.inlineKeyboard([
    ...categories.map((category) => [
      Markup.button.callback(
        `🗑️ ${category.name}`,
        `DELETE_CATEGORY:${category.id}`,
      ),
    ]),
    [Markup.button.callback("⬅️ Back", "ADMIN_PRODUCTS")],
  ]);
}

export function deleteSubcategoriesKeyboard(subcategories, categoryId) {
  return Markup.inlineKeyboard([
    ...subcategories.map((subcategory) => [
      Markup.button.callback(
        `🗑️ ${subcategory.name}`,
        `DELETE_SUBCATEGORY:${subcategory.id}`,
      ),
    ]),
    [
      Markup.button.callback(
        "⬅️ Back to Categories",
        "DELETE_SUBCATEGORY_MENU",
      ),
    ],
    [Markup.button.callback("⬅️ Shop Manager", "ADMIN_PRODUCTS")],
  ]);
}
