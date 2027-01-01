import { translate } from "./profile.translations.js";
import { formatMoney, fromMinorUnits } from "../../utils/money.js";

const languageLocales = {
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
  zh: "zh-CN",
  hi: "hi-IN",
  ru: "ru-RU",
  ar: "ar",
};

export function profileMessage({
  user,
  wallet,
  ratingSummary,
  language,
  totalDeals,
}) {
  const locale = languageLocales[language] || "en-US";

  const available = `$${formatMoney(fromMinorUnits(wallet.availableBalance))}`;

  const locked = `$${formatMoney(fromMinorUnits(wallet.lockedBalance))}`;

  const totalCents =
    Number(wallet.availableBalance) + Number(wallet.lockedBalance);

  const total = `$${formatMoney(fromMinorUnits(totalCents))}`;

  const joined = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(new Date(user.createdAt));

  const averageRating = Number(ratingSummary.average) || 0;
  const totalReviews = Number(ratingSummary.total) || 0;

  const ratingText =
    totalReviews > 0
      ? `${averageRating.toFixed(1)}/5.0`
      : translate(language, "noReviews");

  const reviewText = translate(
    language,
    totalReviews === 1 ? "review" : "reviews",
  );

  return [
    `👤 <b>${translate(language, "profileTitle")}</b>`,
    "",
    `${translate(language, "username")}: ${
      user.username ? `@${user.username}` : translate(language, "notSet")
    }`,
    `${translate(language, "telegramId")}: <a href="tg://user?id=${user.telegramId}">${user.telegramId}</a>`,
    `${translate(language, "preferredLanguage")}: ${
      translate(language, "languageName")
    }`,
    `${translate(language, "joined")}: ${joined}`,
    "",
    `💵 ${translate(language, "availableBalance")}: ${available}`,
    `🔒 ${translate(language, "lockedBalance")}: ${locked}`,
    `💰 ${translate(language, "totalBalance")}: ${total}`,
    "",
    `🤝 ${translate(language, "totalDeals")}: ${totalDeals}`,
    "",
    `⭐ <b>${translate(language, "reputation")}</b>`,
    `${translate(language, "rating")}: ${ratingText}`,
    `${translate(language, "reviewCount")}: ${totalReviews} ${
      totalReviews === 1
        ? translate(language, "review")
        : translate(language, "reviews")
    }`,
  ].join("\n");
}
