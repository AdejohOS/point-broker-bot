import { ProductService } from "./product.service.js";
import { CategoryRepository } from "./category.repository.js";

import {
  shopWelcomeContent,
  shopCategoriesContent,
  shopSubcategoriesContent,
  shopListContent,
  shopProductContent,
} from "./shop.content.js";
import { translateShop } from "./shop.translations.js";

import {
  shopCategoriesKeyboard,
  shopSubcategoriesKeyboard,
  shopListKeyboard,
  shopProductKeyboard,
  shopMainKeyboard,
} from "./shop.keyboard.js";

import { OrderService } from "../order/order.service.js";
import {
  buyerOrdersCategoriesKeyboard,
  buyerOrderListKeyboard,
  buyerOrderDetailsKeyboard,
} from "../order/order.keyboard.js";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";

const DATE_LOCALES = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  zh: "zh-CN",
  hi: "hi-IN",
  ru: "ru-RU",
  ar: "ar",
};

const ORDER_STATUS_KEYS = {
  pending: "orderStatusPending",
  processing: "orderStatusProcessing",
  shipped: "orderStatusShipped",
  delivered: "orderStatusDelivered",
  completed: "orderStatusCompleted",
  refunded: "orderStatusRefunded",
  disputed: "orderStatusDisputed",
  cancelled: "orderStatusCancelled",
};

function shopLanguage(ctx) {
  return ctx.state.user?.preferredLanguage || "en";
}

export function registerShopActions(bot) {
  bot.action("SHOP", async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);

    await ctx.editMessageText(
      shopWelcomeContent(language),
      {
        parse_mode: "HTML",
        reply_markup: shopMainKeyboard(language).reply_markup,
      },
    );
  });
  // 2. Open shop: show categories.
  bot.action("SHOP_CATEGORIES", async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);
    const categories = await CategoryRepository.findAll();

    await ctx.editMessageText(shopCategoriesContent(categories, language), {
      parse_mode: "HTML",
      reply_markup: shopCategoriesKeyboard(categories, language).reply_markup,
    });
  });

  // 2. Select a category: show its subcategories.
  bot.action(/^SHOP_CATEGORY:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);
    const category = await CategoryRepository.findCategoryById(ctx.match[1]);

    if (!category) {
      return ctx.reply(translateShop(language, "categoryNotFound"));
    }

    const subcategories = await CategoryRepository.findSubcategories(
      category.id,
    );

    await ctx.editMessageText(
      shopSubcategoriesContent(category, subcategories, language),
      {
        parse_mode: "HTML",
        reply_markup: shopSubcategoriesKeyboard(
          subcategories,
          category.id,
          language,
        ).reply_markup,
      },
    );
  });

  // 3. Select a subcategory: show its products.
  bot.action(/^SHOP_SUBCATEGORY:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);
    const subcategory = await CategoryRepository.findSubcategoryById(
      ctx.match[1],
    );

    if (!subcategory) {
      return ctx.reply(translateShop(language, "subcategoryNotFound"));
    }

    const result = await ProductService.listBySubcategory(subcategory.id);
    const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

    await ctx.editMessageText(
      shopListContent(result.products, 1, totalPages, language),
      {
        parse_mode: "HTML",
        reply_markup: shopListKeyboard(
          1,
          totalPages,
          result.products,
          subcategory.id,
          language,
        ).reply_markup,
      },
    );
  });

  // 4. Paginate products within the same subcategory.
  bot.action(/^SHOP_PRODUCTS:([^:]+):(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);
    const subcategoryId = ctx.match[1];
    const page = Number(ctx.match[2]);

    const subcategory =
      await CategoryRepository.findSubcategoryById(subcategoryId);

    if (!subcategory) {
      return ctx.reply(translateShop(language, "subcategoryNotFound"));
    }

    const result = await ProductService.listBySubcategory(subcategoryId, page);

    const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

    await ctx.editMessageText(
      shopListContent(result.products, page, totalPages, language),
      {
        parse_mode: "HTML",
        reply_markup: shopListKeyboard(
          page,
          totalPages,
          result.products,
          subcategoryId,
          language,
        ).reply_markup,
      },
    );
  });

  // 5. Return from a product list to its subcategory.

  bot.action(/^SHOP_SUBCATEGORY_BACK:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);
    const subcategory = await CategoryRepository.findSubcategoryById(
      ctx.match[1],
    );

    if (!subcategory) {
      return ctx.reply(translateShop(language, "subcategoryNotFound"));
    }

    const parentCategory = await CategoryRepository.findCategoryById(
      subcategory.categoryId,
    );

    if (!parentCategory) {
      return ctx.reply(translateShop(language, "categoryNotFound"));
    }

    const subcategories = await CategoryRepository.findSubcategories(
      subcategory.categoryId,
    );

    await ctx.editMessageText(
      shopSubcategoriesContent(parentCategory, subcategories, language),
      {
        parse_mode: "HTML",
        reply_markup: shopSubcategoriesKeyboard(
          subcategories,
          subcategory.categoryId,
          language,
        ).reply_markup,
      },
    );
  });

  // 6. View product details.
  bot.action(/^SHOP_PRODUCT:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);
    const product = await ProductService.getProduct(ctx.match[1]);

    if (!product || product.status !== "active") {
      return ctx.reply(translateShop(language, "productUnavailable"));
    }

    await ctx.editMessageText(shopProductContent(product, language), {
      parse_mode: "HTML",
      reply_markup: shopProductKeyboard(product, language).reply_markup,
    });
  });

  bot.action("MY_ORDERS", async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);

    await ctx.editMessageText(
      `📦 <b>${translateShop(language, "myOrders")}</b>\n\n${translateShop(language, "myOrdersDescription")}`,
      {
        parse_mode: "HTML",
        reply_markup: buyerOrdersCategoriesKeyboard(language).reply_markup,
      },
    );
  });
  bot.action(
    /^BUYER_ORDER_LIST:(awaiting|processing|completed):(\d+)$/,
    async (ctx) => {
      await ctx.answerCbQuery();

      const language = shopLanguage(ctx);

      try {
        const category = ctx.match[1];
        const page = Number(ctx.match[2]);

        const result = await OrderService.buyerList(
          ctx.from.id,
          category,
          page,
        );

        const totalPages = Math.max(1, Math.ceil(result.total / result.limit));

        const titles = {
          awaiting: `📨 ${translateShop(language, "awaitingConfirmation")}`,
          processing: `⚙️ ${translateShop(language, "processingOrders")}`,
          completed: `✅ ${translateShop(language, "completedOrders")}`,
        };

        if (!result.orders.length) {
          return ctx.editMessageText(
            `${titles[category]}\n\n${translateShop(language, "noOrdersInCategory")}`,
            {
              reply_markup: buyerOrdersCategoriesKeyboard(language)
                .reply_markup,
            },
          );
        }

        const message = [
          `<b>${titles[category]}</b>`,
          "",
          ...result.orders.map(
            (order) =>
              `📦 <b>${order.productTitle}</b>\n${translateShop(language, "reference")}: <code>${order.orderNumber}</code>\n${translateShop(language, "amount")}: $${formatMoney(fromMinorUnits(order.amount))}`,
          ),
          "",
          translateShop(language, "selectOrder"),
        ].join("\n");

        await ctx.editMessageText(message, {
          parse_mode: "HTML",
          reply_markup: buyerOrderListKeyboard(
            category,
            page,
            totalPages,
            result.orders,
            language,
          ).reply_markup,
        });
      } catch (error) {
        console.error(error);
        await ctx.reply(translateShop(language, "error"));
      }
    },
  );
  bot.action(/^BUYER_VIEW_ORDER:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();

    const language = shopLanguage(ctx);

    try {
      const order = await OrderService.getBuyerOrder(ctx.match[1], ctx.from.id);

      const message = [
        `📦 <b>${translateShop(language, "orderDetails")}</b>`,
        "",
        `${translateShop(language, "product")}: ${order.productTitle}`,
        `${translateShop(language, "reference")}: <code>${order.orderNumber}</code>`,
        `${translateShop(language, "amount")}: $${formatMoney(fromMinorUnits(order.amount))}`,
        `${translateShop(language, "status")}: ${translateShop(language, ORDER_STATUS_KEYS[order.status] ?? order.status)}`,
        `${translateShop(language, "date")}: ${new Date(order.createdAt).toLocaleString(DATE_LOCALES[language] || DATE_LOCALES.en)}`,
      ].join("\n");

      await ctx.editMessageText(message, {
        parse_mode: "HTML",
        reply_markup: buyerOrderDetailsKeyboard(order, language).reply_markup,
      });
    } catch (error) {
      console.error(error);
      await ctx.reply(translateShop(language, "error"));
    }
  });
}
