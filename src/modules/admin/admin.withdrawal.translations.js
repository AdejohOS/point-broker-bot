export const adminWithdrawalTranslations = {
  en: {
    approvalTitle: "🎉 Withdrawal Approved",
    approvalMessage:
      "Your withdrawal has been approved and processed successfully.",
    rejectionTitle: "❌ Withdrawal Rejected",
    rejectionMessage: "The withdrawal request was rejected.",
    refundMessage: "The funds have been returned to your available balance.",
  },
  fr: {
    approvalTitle: "🎉 Retrait approuvé",
    approvalMessage: "Votre retrait a été approuvé et traité avec succès.",
    rejectionTitle: "❌ Retrait refusé",
    rejectionMessage: "La demande de retrait a été refusée.",
    refundMessage: "Les fonds ont été reversés sur votre solde disponible.",
  },
  es: {
    approvalTitle: "🎉 Retiro aprobado",
    approvalMessage: "Tu retiro ha sido aprobado y procesado correctamente.",
    rejectionTitle: "❌ Retiro rechazado",
    rejectionMessage: "La solicitud de retiro ha sido rechazada.",
    refundMessage: "Los fondos se han devuelto a tu saldo disponible.",
  },

  de: {
    approvalTitle: "🎉 Auszahlung genehmigt",
    approvalMessage:
      "Deine Auszahlung wurde genehmigt und erfolgreich verarbeitet.",
    rejectionTitle: "❌ Auszahlung abgelehnt",
    rejectionMessage: "Der Auszahlungsantrag wurde abgelehnt.",
    refundMessage:
      "Der Betrag wurde deinem verfügbaren Guthaben gutgeschrieben.",
  },

  zh: {
    approvalTitle: "🎉 提现已批准",
    approvalMessage: "您的提现已获批准并成功处理。",
    rejectionTitle: "❌ 提现已拒绝",
    rejectionMessage: "您的提现申请已被拒绝。",
    refundMessage: "资金已退回到您的可用余额。",
  },

  hi: {
    approvalTitle: "🎉 निकासी स्वीकृत",
    approvalMessage:
      "आपकी निकासी स्वीकृत हो गई है और सफलतापूर्वक पूरी कर दी गई है।",
    rejectionTitle: "❌ निकासी अस्वीकृत",
    rejectionMessage: "आपका निकासी अनुरोध अस्वीकार कर दिया गया है।",
    refundMessage: "राशि आपके उपलब्ध बैलेंस में वापस कर दी गई है।",
  },
};

export function translateWithdrawal(language, key, ...args) {
  const selectedLanguage = adminWithdrawalTranslations[language]
    ? language
    : "en";

  const value =
    adminWithdrawalTranslations[selectedLanguage][key] ??
    adminWithdrawalTranslations.en[key];

  return typeof value === "function" ? value(...args) : (value ?? key);
}
