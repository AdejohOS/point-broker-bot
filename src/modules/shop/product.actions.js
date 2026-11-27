import { Markup } from "telegraf";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";
import {
  setProductState,
  getProductState,
  clearProductState,
} from "./product.state.js";

import { UserRepository } from "../user/user.repository.js";
import { ProductService } from "./product.service.js";
import { CategoryRepository } from "./category.repository.js";

import {
  categoriesKeyboard,
  subcategoriesKeyboard,
  deleteCategoriesKeyboard,
  deleteSubcategoriesKeyboard,
} from "./category.keyboard.js";

import {
  productDetailsContent,
  productListContent,
} from "./product.content.js";

import {
  productDetailsKeyboard,
  productListKeyboard,
  adminProductMenuKeyboard,
} from "./product.keyboard.js";

import { PRODUCT_STATUS } from "../../utils/references.js";

import { CategoryService } from "./category.service.js";

export function registerProductActions(bot) {
  bot.action("ADD_CATEGORY", async (ctx) => {
    await ctx.answerCbQuery();

    setProductState(ctx.from.id, { step: "CATEGORY_NAME" });

    await ctx.reply("📁 Enter the new category name:", {
      reply_markup: { force_reply: true },
    });
  });

  bot.action("ADD_SUBCATEGORY", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const categories = await CategoryRepository.findAll();

      if (!categories.length) {
        return ctx.reply("Create a category first.");
      }

      setProductState(ctx.from.id, { step: "SELECT_PARENT_CATEGORY" });

      await ctx.reply("📂 Choose the parent category:", {
        reply_markup: categoriesKeyboard(categories, "SELECT_PARENT_CATEGORY")
          .reply_markup,
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load categories.");
    }
  });

  bot.action(/^SELECT_PARENT_CATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const state = getProductState(ctx.from.id);

      if (!state || state.step !== "SELECT_PARENT_CATEGORY") {
        return ctx.reply("This session has expired. Please start again.");
      }

      const category = await CategoryService.getCategory(ctx.match[1]);

      if (!category) {
        return ctx.reply("Category not found. Please try again.");
      }

      setProductState(ctx.from.id, {
        step: "SUBCATEGORY_NAME",
        categoryId: category.id,
        categoryName: category.name,
      });

      await ctx.reply(
        `📂 Parent category: ${category.name}\n\nEnter the subcategory name:`,
        { reply_markup: { force_reply: true } },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to select the category.");
    }
  });

  // Start editing a category.
  bot.action("EDIT_CATEGORY", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const categories = await CategoryRepository.findAll();

      if (!categories.length) {
        return ctx.reply("No categories available to edit.");
      }

      setProductState(ctx.from.id, {
        step: "EDIT_CATEGORY_PICK",
      });

      await ctx.reply("✏️ Select a category to edit:", {
        reply_markup: categoriesKeyboard(categories, "EDIT_CATEGORY_PICK")
          .reply_markup,
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load categories.");
    }
  });

  // Select the category to edit.
  bot.action(/^EDIT_CATEGORY_PICK:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_CATEGORY_PICK") {
      return ctx.reply("This session has expired. Please start again.");
    }

    const category = await CategoryService.getCategory(ctx.match[1]);

    if (!category) {
      return ctx.reply("Category not found.");
    }

    setProductState(ctx.from.id, {
      step: "EDIT_CATEGORY_FIELD",
      categoryId: category.id,
      categoryName: category.name,
    });

    await ctx.reply(
      `Editing category: ${category.name}\n\nWhat would you like to change?`,
      {
        reply_markup: Markup.inlineKeyboard([
          [Markup.button.callback("✏️ Edit Name", "EDIT_CATEGORY_FIELD:name")],
          [
            Markup.button.callback(
              "📝 Edit Description",
              "EDIT_CATEGORY_FIELD:description",
            ),
          ],
          [Markup.button.callback("❌ Cancel", "CANCEL_PRODUCT")],
        ]).reply_markup,
      },
    );
  });

  // Choose the category field.
  bot.action(/^EDIT_CATEGORY_FIELD:(name|description)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_CATEGORY_FIELD") {
      return ctx.reply("This session has expired. Please start again.");
    }

    const field = ctx.match[1];

    setProductState(ctx.from.id, {
      ...state,
      step:
        field === "name" ? "EDIT_CATEGORY_NAME" : "EDIT_CATEGORY_DESCRIPTION",
    });

    await ctx.reply(
      field === "name"
        ? "✏️ Enter the new category name:"
        : "📝 Enter the new category description. Send - to clear it.",
      { reply_markup: { force_reply: true } },
    );
  });

  // Start editing a subcategory.
  bot.action("EDIT_SUBCATEGORY", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const categories = await CategoryRepository.findAll();

      if (!categories.length) {
        return ctx.reply("Create a category first.");
      }

      setProductState(ctx.from.id, {
        step: "EDIT_SUBCATEGORY_CATEGORY",
      });

      await ctx.reply("📂 Select the category:", {
        reply_markup: categoriesKeyboard(
          categories,
          "EDIT_SUBCATEGORY_CATEGORY",
        ).reply_markup,
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load categories.");
    }
  });

  // Select the parent category.
  bot.action(/^EDIT_SUBCATEGORY_CATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_SUBCATEGORY_CATEGORY") {
      return ctx.reply("This session has expired. Please start again.");
    }

    try {
      const category = await CategoryService.getCategory(ctx.match[1]);

      if (!category) {
        return ctx.reply("Category not found.");
      }

      const subcategories = await CategoryRepository.findSubcategories(
        category.id,
      );

      if (!subcategories.length) {
        return ctx.reply("This category has no subcategories.");
      }

      setProductState(ctx.from.id, {
        step: "EDIT_SUBCATEGORY_PICK",
        categoryId: category.id,
        categoryName: category.name,
      });

      await ctx.reply(`Select a subcategory under ${category.name}:`, {
        reply_markup: subcategoriesKeyboard(
          subcategories,
          "EDIT_SUBCATEGORY_PICK",
        ).reply_markup,
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load subcategories.");
    }
  });

  // Select the subcategory to edit.
  bot.action(/^EDIT_SUBCATEGORY_PICK:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_SUBCATEGORY_PICK") {
      return ctx.reply("This session has expired. Please start again.");
    }

    try {
      const subcategory = await CategoryService.getSubcategory(ctx.match[1]);

      if (!subcategory || subcategory.categoryId !== state.categoryId) {
        return ctx.reply("Subcategory not found under this category.");
      }

      setProductState(ctx.from.id, {
        ...state,
        step: "EDIT_SUBCATEGORY_FIELD",
        subcategoryId: subcategory.id,
        subcategoryName: subcategory.name,
      });

      await ctx.reply(
        `Editing subcategory: ${subcategory.name}\n\nWhat would you like to change?`,
        {
          reply_markup: Markup.inlineKeyboard([
            [
              Markup.button.callback(
                "✏️ Edit Name",
                "EDIT_SUBCATEGORY_FIELD:name",
              ),
            ],
            [
              Markup.button.callback(
                "📝 Edit Description",
                "EDIT_SUBCATEGORY_FIELD:description",
              ),
            ],
            [Markup.button.callback("❌ Cancel", "CANCEL_PRODUCT")],
          ]).reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load the subcategory.");
    }
  });

  // Choose the subcategory field.
  bot.action(/^EDIT_SUBCATEGORY_FIELD:(name|description)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_SUBCATEGORY_FIELD") {
      return ctx.reply("This session has expired. Please start again.");
    }

    const field = ctx.match[1];

    setProductState(ctx.from.id, {
      ...state,
      step:
        field === "name"
          ? "EDIT_SUBCATEGORY_NAME"
          : "EDIT_SUBCATEGORY_DESCRIPTION",
    });

    await ctx.reply(
      field === "name"
        ? "✏️ Enter the new subcategory name:"
        : "📝 Enter the new subcategory description. Send - to clear it.",
      { reply_markup: { force_reply: true } },
    );
  });

  bot.action("ADMIN_PRODUCTS", async (ctx) => {
    await ctx.answerCbQuery();

    await ctx.editMessageText(
      `📦 <b>Shop Manager</b>

Choose an option.`,
      {
        parse_mode: "HTML",
        reply_markup: adminProductMenuKeyboard().reply_markup,
      },
    );
  });

  bot.action(/^ADMIN_PRODUCT_LIST:(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const page = Number(ctx.match[1]);
    const result = await ProductService.adminList(page);

    const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

    await ctx.editMessageText(
      productListContent(result.products, page, totalPages, result.limit),
      {
        parse_mode: "HTML",
        reply_markup: productListKeyboard(page, totalPages, result.products)
          .reply_markup,
      },
    );
  });

  // Start product creation by choosing a category.
  bot.action("ADD_PRODUCT", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const categoryList = await CategoryRepository.findAll();

      if (!categoryList.length) {
        return ctx.reply(
          "No categories exist yet. Create a category and subcategory before adding products.",
        );
      }

      setProductState(ctx.from.id, {
        step: "SELECT_CATEGORY",
      });

      await ctx.reply("📂 Select a product category:", {
        reply_markup: categoriesKeyboard(categoryList).reply_markup,
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load categories. Please try again.");
    }
  });

  // Select a category and display its subcategories.
  bot.action(/^SELECT_CATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const state = getProductState(ctx.from.id);

      if (!state || state.step !== "SELECT_CATEGORY") {
        return ctx.reply(
          "This product creation session has expired. Please start again.",
        );
      }

      const categoryId = ctx.match[1];
      const categoryList = await CategoryRepository.findAll();
      const category = categoryList.find((item) => item.id === categoryId);

      if (!category) {
        return ctx.reply("Category not found. Please start again.");
      }

      const subcategoryList =
        await CategoryRepository.findSubcategories(categoryId);

      if (!subcategoryList.length) {
        return ctx.reply(
          "This category has no subcategories yet. Add a subcategory before creating a product.",
        );
      }

      setProductState(ctx.from.id, {
        step: "SELECT_SUBCATEGORY",
        categoryId: category.id,
        categoryName: category.name,
      });

      await ctx.editMessageText(
        `📂 Category: <b>${category.name}</b>\n\nSelect a subcategory:`,
        {
          parse_mode: "HTML",
          reply_markup: subcategoriesKeyboard(subcategoryList).reply_markup,
        },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to load subcategories. Please try again.");
    }
  });

  // Select a subcategory, then begin the existing product form.
  bot.action(/^SELECT_SUBCATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const state = getProductState(ctx.from.id);

      if (!state || state.step !== "SELECT_SUBCATEGORY" || !state.categoryId) {
        return ctx.reply(
          "This product creation session has expired. Please start again.",
        );
      }

      const subcategoryId = ctx.match[1];
      const subcategory =
        await CategoryRepository.findSubcategoryById(subcategoryId);

      if (!subcategory || subcategory.categoryId !== state.categoryId) {
        return ctx.reply("Invalid subcategory selection. Please select again.");
      }

      setProductState(ctx.from.id, {
        ...state,
        step: "TITLE",
        subcategoryId: subcategory.id,
        subcategoryName: subcategory.name,
      });

      await ctx.editMessageText(
        `✅ Category: <b>${state.categoryName}</b>\n` +
          `✅ Subcategory: <b>${subcategory.name}</b>\n\n` +
          "Now enter the product title using the message prompt.",
        { parse_mode: "HTML" },
      );

      await ctx.reply("📦 Enter product title:", {
        reply_markup: { force_reply: true },
      });
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to select subcategory. Please try again.");
    }
  });

  // Start editing a product's category.
  bot.action(/^EDIT_PRODUCT_CATEGORY:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const productId = ctx.match[1];
    const product = await ProductService.getProduct(productId);

    if (!product) {
      return ctx.reply("Product not found.");
    }

    const categories = await CategoryRepository.findAll();

    if (!categories.length) {
      return ctx.reply("No categories available.");
    }

    setProductState(ctx.from.id, {
      step: "EDIT_PRODUCT_PICK_CATEGORY",
      productId: product.id,
    });

    await ctx.editMessageText(
      `📁 <b>Select a new category</b>\n\nProduct: ${product.title}`,
      {
        parse_mode: "HTML",
        reply_markup: categoriesKeyboard(
          categories,
          "EDIT_PRODUCT_CATEGORY_PICK",
        ).reply_markup,
      },
    );
  });

  // Select a category, then choose a subcategory within it.
  bot.action(/^EDIT_PRODUCT_CATEGORY_PICK:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_PRODUCT_PICK_CATEGORY") {
      return ctx.reply("This editing session has expired. Please try again.");
    }

    const category = await CategoryService.getCategory(ctx.match[1]);

    if (!category) {
      return ctx.reply("Category not found.");
    }

    const subcategories = await CategoryRepository.findSubcategories(
      category.id,
    );

    if (!subcategories.length) {
      return ctx.editMessageText(
        `No subcategories exist under <b>${category.name}</b>.\n\n` +
          "Please choose another category or create a subcategory first.",
        {
          parse_mode: "HTML",
          reply_markup: categoriesKeyboard(
            await CategoryRepository.findAll(),
            "EDIT_SUB_PICK",
          ).reply_markup,
        },
      );
    }

    setProductState(ctx.from.id, {
      ...state,
      step: "EDIT_PRODUCT_PICK_SUBCATEGORY",
      categoryId: category.id,
      categoryName: category.name,
    });

    const keyboard = subcategoriesKeyboard(
      subcategories,
      "EDIT_SUB_PICK",
      `VIEW_PRODUCT:${state.productId}`,
    ).reply_markup;

    // Inspect every button's callback data.
    for (const row of keyboard.inline_keyboard) {
      for (const button of row) {
        const callbackData = button.callback_data ?? "";
        const bytes = Buffer.byteLength(callbackData, "utf8");

        console.log("SUBCATEGORY KEYBOARD:", {
          text: button.text,
          callbackData,
          bytes,
        });
      }
    }

    await ctx.editMessageText(
      `📂 <b>Select a subcategory</b>\n\n` +
        `Product: ${state.productId}\n` +
        `Category: ${category.name}`,
      {
        parse_mode: "HTML",
        reply_markup: keyboard,
      },
    );
  });

  // Start editing only the product's subcategory.
  bot.action(/^EDIT_PRODUCT_SUBCATEGORY:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const product = await ProductService.getProduct(ctx.match[1]);

    if (!product) {
      return ctx.reply("Product not found.");
    }

    const subcategories = await CategoryRepository.findSubcategories(
      product.categoryId,
    );

    if (!subcategories.length) {
      return ctx.reply(
        "No subcategories are available under this product's category.",
      );
    }

    setProductState(ctx.from.id, {
      step: "EDIT_PRODUCT_PICK_SUBCATEGORY",
      productId: product.id,
      categoryId: product.categoryId,
      categoryName: product.categoryName,
    });

    await ctx.editMessageText(
      `📂 <b>Select a new subcategory</b>\n\n` +
        `Product: ${product.title}\n` +
        `Category: ${product.categoryName}`,
      {
        parse_mode: "HTML",
        reply_markup: subcategoriesKeyboard(
          subcategories,
          "EDIT_SUB_PICK",
          `VIEW_PRODUCT:${product.id}`,
        ).reply_markup,
      },
    );
  });

  // Save the selected subcategory to the product.
  bot.action(/^EDIT_SUB_PICK:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const state = getProductState(ctx.from.id);

    if (!state || state.step !== "EDIT_PRODUCT_PICK_SUBCATEGORY") {
      return ctx.reply("This editing session has expired. Please try again.");
    }

    const subcategory = await CategoryRepository.findSubcategoryById(
      ctx.match[1],
    );

    if (!subcategory) {
      return ctx.reply("Subcategory not found.");
    }

    // Prevent assigning a subcategory from another category.
    if (subcategory.categoryId !== state.categoryId) {
      return ctx.reply(
        "This subcategory does not belong to the selected category.",
      );
    }

    try {
      await ProductService.update(state.productId, {
        subcategoryId: subcategory.id,
      });

      clearProductState(ctx.from.id);

      const updatedProduct = await ProductService.getProduct(state.productId);

      if (!updatedProduct) {
        return ctx.editMessageText(
          "Product updated, but could not reload its details.",
        );
      }

      await ctx.editMessageText(productDetailsContent(updatedProduct), {
        parse_mode: "HTML",
        reply_markup: productDetailsKeyboard(updatedProduct).reply_markup,
      });
    } catch (error) {
      console.error("Failed to update product subcategory:", error);

      await ctx.reply(
        "Failed to update the product's subcategory. Please try again.",
      );
    }
  });

  // Cancel product creation.
  bot.action("CANCEL_PRODUCT", async (ctx) => {
    await ctx.answerCbQuery();
    clearProductState(ctx.from.id);

    await ctx.editMessageText("❌ Product creation cancelled.", {
      reply_markup: {
        inline_keyboard: [
          [{ text: "⬅️ Shop Manager", callback_data: "ADMIN_PRODUCTS" }],
        ],
      },
    });
  });

  // Save product.
  bot.action("SAVE_PRODUCT", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const state = getProductState(ctx.from.id);

      if (
        !state ||
        state.step !== "CONFIRM" ||
        !state.subcategoryId ||
        !state.title ||
        !state.description ||
        state.price == null ||
        state.stock == null
      ) {
        return ctx.reply("Product details are incomplete. Please start again.");
      }

      const subcategory = await CategoryRepository.findSubcategoryById(
        state.subcategoryId,
      );

      if (!subcategory || subcategory.categoryId !== state.categoryId) {
        return ctx.reply(
          "The selected subcategory is no longer valid. Please start again.",
        );
      }

      const admin = await UserRepository.findByTelegramId(ctx.from.id);

      if (!admin) {
        return ctx.reply("Admin account not found.");
      }

      const product = await ProductService.create({
        subcategoryId: state.subcategoryId,
        title: state.title,
        description: state.description,
        price: state.price,
        stock: state.stock,
        createdBy: admin.id,
      });

      clearProductState(ctx.from.id);

      await ctx.editMessageText(
        `✅ Product created successfully.\n\n` +
          `<b>${product.title}</b>\n` +
          `Category: ${state.categoryName}\n` +
          `Subcategory: ${state.subcategoryName}`,
        { parse_mode: "HTML" },
      );
    } catch (error) {
      console.error(error);
      await ctx.reply("Unable to create product. Please try again.");
    }
  });

  // View product.
  bot.action(/^VIEW_PRODUCT:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const product = await ProductService.getProduct(ctx.match[1]);

    if (!product) {
      return ctx.reply("Product not found.");
    }

    await ctx.editMessageText(productDetailsContent(product), {
      parse_mode: "HTML",
      reply_markup: productDetailsKeyboard(product).reply_markup,
    });
  });

  // Edit product fields.
  for (const [action, field, prompt] of [
    ["EDIT_PRODUCT_TITLE", "title", "✏ Enter the new title."],
    [
      "EDIT_PRODUCT_DESCRIPTION",
      "description",
      "📝 Enter the new description.",
    ],
    ["EDIT_PRODUCT_PRICE", "price", "💰 Enter the new price."],
    ["EDIT_PRODUCT_STOCK", "stock", "📦 Enter the new stock quantity."],
  ]) {
    bot.action(new RegExp(`^${action}:(.+)$`), async (ctx) => {
      await ctx.answerCbQuery();

      setProductState(ctx.from.id, {
        step: "EDIT",
        field,
        productId: ctx.match[1],
      });

      await ctx.reply(prompt, {
        reply_markup: { force_reply: true },
      });
    });
  }

  // Activate / deactivate products.
  for (const [action, status] of [
    ["ACTIVATE_PRODUCT", PRODUCT_STATUS.ACTIVE],
    ["DEACTIVATE_PRODUCT", PRODUCT_STATUS.INACTIVE],
  ]) {
    bot.action(new RegExp(`^${action}:(.+)$`), async (ctx) => {
      await ctx.answerCbQuery();

      try {
        const id = ctx.match[1];

        await ProductService.update(id, { status });
        const product = await ProductService.getProduct(id);

        if (!product) {
          return ctx.reply("Product not found.");
        }

        await ctx.editMessageText(productDetailsContent(product), {
          parse_mode: "HTML",
          reply_markup: productDetailsKeyboard(product).reply_markup,
        });
      } catch (error) {
        console.error(error);
        await ctx.reply("Unable to update product status.");
      }
    });
  }

  // Ask for confirmation before deleting a product.
  bot.action(/^DELETE_PRODUCT:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const product = await ProductService.getProduct(ctx.match[1]);

    if (!product) {
      return ctx.reply("Product not found.");
    }

    const hasOrders = await ProductService.hasOrders(product.id);

    if (hasOrders) {
      return ctx.editMessageText(
        `⚠️ <b>Product cannot be permanently deleted</b>\n\n` +
          `<b>${product.title}</b> has existing orders.\n\n` +
          "Deactivate it instead to preserve order history.",
        {
          parse_mode: "HTML",
          reply_markup: productDetailsKeyboard(product).reply_markup,
        },
      );
    }

    await ctx.editMessageText(
      `⚠️ <b>Confirm Product Deletion</b>\n\n` +
        `Product: <b>${product.title}</b>\n` +
        `Price: $${formatMoney(fromMinorUnits(product.price))}\n\n` +
        "This action cannot be undone. Do you want to continue?",
      {
        parse_mode: "HTML",
        reply_markup: Markup.inlineKeyboard([
          [
            Markup.button.callback(
              "🗑️ Yes, Delete",
              `CONFIRM_DELETE_PRODUCT:${product.id}`,
            ),
            Markup.button.callback("❌ Cancel", `VIEW_PRODUCT:${product.id}`),
          ],
        ]).reply_markup,
      },
    );
  });

  // Permanently delete only when no orders reference the product.
  bot.action(/^CONFIRM_DELETE_PRODUCT:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const result = await ProductService.deleteIfNoOrders(ctx.match[1]);

      if (!result.success && result.reason === "not_found") {
        return ctx.editMessageText("Product not found.");
      }

      if (!result.success && result.reason === "has_orders") {
        return ctx.editMessageText(
          "This product now has an order and cannot be deleted. Deactivate it instead.",
        );
      }

      await ctx.editMessageText("✅ Product deleted successfully.", {
        reply_markup: Markup.inlineKeyboard([
          [
            Markup.button.callback(
              "📋 Back to Products",
              "ADMIN_PRODUCT_LIST:1",
            ),
          ],
          [Markup.button.callback("⬅️ Shop Manager", "ADMIN_PRODUCTS")],
        ]).reply_markup,
      });
    } catch (error) {
      console.error("Product deletion failed:", error);

      await ctx.reply(
        "Could not delete this product. It may be referenced by another record.",
      );
    }
  });

  // Show categories that can be considered for deletion.
  bot.action("DELETE_CATEGORY_MENU", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const categories = await CategoryRepository.findAll();

      if (!categories.length) {
        return ctx.reply("There are no categories to delete.");
      }

      await ctx.reply("🗑️ Select a category to delete:", {
        reply_markup: deleteCategoriesKeyboard(categories).reply_markup,
      });
    } catch (error) {
      console.error("Failed to load categories for deletion:", error);
      await ctx.reply("Unable to load categories. Please try again.");
    }
  });

  // Choose a category before selecting a subcategory to delete.
  bot.action("DELETE_SUBCATEGORY_MENU", async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const categories = await CategoryRepository.findAll();

      if (!categories.length) {
        return ctx.reply("There are no categories available.");
      }

      await ctx.reply("🗑️ Select the category containing the subcategory:", {
        reply_markup: categoriesKeyboard(
          categories,
          "DELETE_SUBCATEGORY_CATEGORY",
        ).reply_markup,
      });
    } catch (error) {
      console.error("Failed to load categories:", error);
      await ctx.reply("Unable to load categories. Please try again.");
    }
  });

  // List subcategories under the selected category.
  bot.action(/^DELETE_SUBCATEGORY_CATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const category = await CategoryService.getCategory(ctx.match[1]);

      if (!category) {
        return ctx.reply("Category not found.");
      }

      const subcategories = await CategoryRepository.findSubcategories(
        category.id,
      );

      if (!subcategories.length) {
        return ctx.reply(
          `There are no subcategories under "${category.name}".`,
        );
      }

      await ctx.reply(`🗑️ Select a subcategory under "${category.name}":`, {
        reply_markup: deleteSubcategoriesKeyboard(subcategories, category.id)
          .reply_markup,
      });
    } catch (error) {
      console.error("Failed to load subcategories:", error);
      await ctx.reply("Unable to load subcategories. Please try again.");
    }
  });

  // Ask for confirmation before deleting a category.
  bot.action(/^DELETE_CATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const category = await CategoryService.getCategory(ctx.match[1]);

      if (!category) {
        return ctx.reply("Category not found.");
      }

      const subcategories = await CategoryRepository.findSubcategories(
        category.id,
      );

      if (subcategories.length > 0) {
        return ctx.reply(
          `⚠️ "${category.name}" contains ${subcategories.length} subcategory/subcategories.\n\nDelete its subcategories first.`,
        );
      }

      await ctx.reply(
        `⚠️ Confirm category deletion\n\n` +
          `Category: ${category.name}\n\n` +
          "This action cannot be undone. Continue?",
        {
          reply_markup: Markup.inlineKeyboard([
            [
              Markup.button.callback(
                "🗑️ Yes, Delete",
                `CONFIRM_DELETE_CATEGORY:${category.id}`,
              ),
              Markup.button.callback("❌ Cancel", "DELETE_CATEGORY_MENU"),
            ],
          ]).reply_markup,
        },
      );
    } catch (error) {
      console.error("Failed to prepare category deletion:", error);
      await ctx.reply("Unable to prepare category deletion.");
    }
  });

  // Confirm and perform category deletion.
  bot.action(/^CONFIRM_DELETE_CATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const result = await CategoryService.deleteCategory(ctx.match[1]);

      if (!result.success && result.reason === "not_found") {
        return ctx.reply("Category not found.");
      }

      if (!result.success && result.reason === "has_subcategories") {
        return ctx.reply(
          "This category now contains subcategories. Delete them first.",
        );
      }

      await ctx.reply("✅ Category deleted successfully.");
    } catch (error) {
      console.error("Category deletion failed:", error);
      await ctx.reply(
        "Could not delete this category. It may still be referenced by another record.",
      );
    }
  });

  // Ask for confirmation before deleting a subcategory.

  bot.action(/^DELETE_SUBCATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const subcategory = await CategoryService.getSubcategory(ctx.match[1]);

      if (!subcategory) {
        return ctx.reply("Subcategory not found.");
      }

      await ctx.reply(
        `⚠️ Confirm subcategory deletion\n\n` +
          `Subcategory: ${subcategory.name}\n\n` +
          "Deletion will be refused if this subcategory contains products. Continue?",
        {
          reply_markup: Markup.inlineKeyboard([
            [
              Markup.button.callback(
                "🗑️ Yes, Delete",
                `CONFIRM_DELETE_SUBCATEGORY:${subcategory.id}`,
              ),
              Markup.button.callback("❌ Cancel", "DELETE_SUBCATEGORY_MENU"),
            ],
          ]).reply_markup,
        },
      );
    } catch (error) {
      console.error("Failed to prepare subcategory deletion:", error);
      await ctx.reply("Unable to prepare subcategory deletion.");
    }
  });

  // Confirm and perform subcategory deletion.
  bot.action(/^CONFIRM_DELETE_SUBCATEGORY:([0-9a-f-]+)$/i, async (ctx) => {
    await ctx.answerCbQuery();

    try {
      const result = await CategoryService.deleteSubcategory(ctx.match[1]);

      if (!result.success && result.reason === "not_found") {
        return ctx.reply("Subcategory not found.");
      }

      if (!result.success && result.reason === "has_products") {
        return ctx.reply(
          "This subcategory now contains products. Remove or move them first.",
        );
      }

      await ctx.reply("✅ Subcategory deleted successfully.");
    } catch (error) {
      console.error("Subcategory deletion failed:", error);
      await ctx.reply(
        "Could not delete this subcategory. It may still be referenced by another record.",
      );
    }
  });
}
