const profileTranslations = {
  en: {
    back: "⬅️ Back to Main Menu",

    profileTitle: "Profile",
    telegramId: "Telegram ID",
    username: "Username",
    status: "Account Status",
    preferredLanguage: "Language",
    languageName: "English",
    joined: "Joined",
    availableBalance: "Available",
    lockedBalance: "Locked",
    totalBalance: "Total",
    notSet: "Not set",

    reputation: "Reputation",
    rating: "Rating",
    reviewCount: "Reviews",
    review: "review",
    reviews: "reviews",
    noReviews: "No ratings yet",
    totalDeals: "Total Deals",
  },

  fr: {
    profileTitle: "Profil",
    telegramId: "ID Telegram",
    username: "Nom d'utilisateur",
    status: "État du compte",
    preferredLanguage: "Langue",
    languageName: "Français",
    joined: "Inscrit depuis",
    availableBalance: "Disponible",
    lockedBalance: "Bloqué",
    totalBalance: "Total",
    notSet: "Non renseigné",

    reputation: "Réputation",
    rating: "Note",
    reviewCount: "Avis",
    review: "avis",
    reviews: "avis",
    noReviews: "Aucune note pour le moment",
    totalDeals: "Total des transactions",
  },

  es: {
    profileTitle: "Perfil",
    telegramId: "ID de Telegram",
    username: "Nombre de usuario",
    status: "Estado de la cuenta",
    preferredLanguage: "Idioma",
    languageName: "Español",
    joined: "Se unió",
    availableBalance: "Disponible",
    lockedBalance: "Bloqueado",
    totalBalance: "Total",
    notSet: "No establecido",

    reputation: "Reputación",
    rating: "Calificación",
    reviewCount: "Reseñas",
    review: "reseña",
    reviews: "reseñas",
    noReviews: "Aún no hay calificaciones",
    totalDeals: "Total de operaciones",
  },

  de: {
    profileTitle: "Profil",
    telegramId: "Telegram-ID",
    username: "Benutzername",
    status: "Kontostatus",
    preferredLanguage: "Sprache",
    languageName: "Deutsch",
    joined: "Mitglied seit",
    availableBalance: "Verfügbar",
    lockedBalance: "Gesperrt",
    totalBalance: "Gesamt",
    notSet: "Nicht festgelegt",

    reputation: "Reputation",
    rating: "Bewertung",
    reviewCount: "Bewertungen",
    review: "Bewertung",
    reviews: "Bewertungen",
    noReviews: "Noch keine Bewertungen",
    totalDeals: "Gesamte Deals",
  },

  zh: {
    profileTitle: "个人资料",
    telegramId: "Telegram 用户 ID",
    username: "用户名",
    status: "账户状态",
    preferredLanguage: "语言",
    languageName: "中文",
    joined: "加入时间",
    availableBalance: "可用余额",
    lockedBalance: "冻结余额",
    totalBalance: "总余额",
    notSet: "未设置",

    reputation: "信誉",
    rating: "评分",
    reviewCount: "评价数",
    review: "条评价",
    reviews: "条评价",
    noReviews: "暂无评分",
    totalDeals: "交易总数",
  },

  hi: {
    profileTitle: "प्रोफ़ाइल",
    telegramId: "Telegram ID",
    username: "यूज़रनेम",
    status: "खाते की स्थिति",
    preferredLanguage: "भाषा",
    languageName: "हिन्दी",
    joined: "सदस्य बने",
    availableBalance: "उपलब्ध",
    lockedBalance: "लॉक",
    totalBalance: "कुल",
    notSet: "सेट नहीं है",

    reputation: "प्रतिष्ठा",
    rating: "रेटिंग",
    reviewCount: "समीक्षाएँ",
    review: "समीक्षा",
    reviews: "समीक्षाएँ",
    noReviews: "अभी तक कोई रेटिंग नहीं",
    totalDeals: "कुल सौदे",
  },

  ru: {
    profileTitle: "Профиль",
    telegramId: "ID Telegram",
    username: "Имя пользователя",
    status: "Статус аккаунта",
    preferredLanguage: "Язык",
    languageName: "Русский",
    joined: "Дата регистрации",
    availableBalance: "Доступно",
    lockedBalance: "Заблокировано",
    totalBalance: "Всего",
    notSet: "Не указано",

    reputation: "Репутация",
    rating: "Рейтинг",
    reviewCount: "Отзывы",
    review: "отзыв",
    reviews: "отзывов",
    noReviews: "Пока нет оценок",
    totalDeals: "Всего сделок",
  },
  ar: {
    back: "⬅️ العودة إلى القائمة الرئيسية",
    profileTitle: "الملف الشخصي",
    telegramId: "معرّف Telegram",
    username: "اسم المستخدم",
    status: "حالة الحساب",
    preferredLanguage: "اللغة",
    languageName: "العربية",
    joined: "تاريخ الانضمام",
    availableBalance: "المتاح",
    lockedBalance: "المجمّد",
    totalBalance: "الإجمالي",
    notSet: "غير محدد",
    reputation: "السمعة",
    rating: "التقييم",
    reviewCount: "التقييمات",
    review: "تقييم",
    reviews: "تقييمات",
    noReviews: "لا توجد تقييمات بعد",
    totalDeals: "إجمالي الصفقات",
  },
};

const DEFAULT_LANGUAGE = "en";

export function getSupportedLanguages() {
  return Object.keys(profileTranslations);
}

export function translate(language, key, variables = {}) {
  const selectedLanguage = profileTranslations[language]
    ? language
    : DEFAULT_LANGUAGE;

  const template =
    profileTranslations[selectedLanguage][key] ??
    profileTranslations[DEFAULT_LANGUAGE][key] ??
    key;

  return template.replace(/\{(\w+)\}/g, (match, name) => {
    return String(variables[name] ?? match);
  });
}
