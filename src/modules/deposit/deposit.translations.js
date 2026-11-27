const translations = {
  en: {
    chooseNetwork: "Choose your preferred deposit network.",
    enterAmount: "Enter the amount you wish to deposit.",
    minimumDeposit: "Minimum deposit:",
    noAddress:
      "No deposit address is available for this network right now. Please contact support.",
    invalidAmount: "❌ Please enter a valid amount.",
    depositTitle: "{network} Deposit",
    amount: "Amount",
    address: "Deposit Address",
    warning: "⚠️ Send ONLY {network} to this address.",
    instruction: "Once payment is completed, tap I Have Deposited.",
    deposited: "I Have Deposited",
    back: "⬅️ Back to Main Menu",
    notificationSent:
      "✅ Payment sent. Your balance will be automatically credited once it’s confirmed on blockchain.",

    backToMainMenu: "⬅️ Back to Main Menu",
  },

  fr: {
    chooseNetwork: "Choisissez votre réseau de dépôt.",
    enterAmount: "Saisissez le montant que vous souhaitez déposer.",
    minimumDeposit: "Dépôt minimum : 20,00 $",
    noAddress:
      "Aucune adresse de dépôt n'est disponible pour ce réseau. Veuillez contacter le support.",
    invalidAmount: "❌ Saisissez un montant valide. Dépôt minimum : 20,00 $.",
    depositTitle: "Dépôt {network}",
    amount: "Montant",
    address: "Adresse de dépôt",
    warning: "⚠️ Envoyez UNIQUEMENT {network} à cette adresse.",
    instruction: "Après le paiement, appuyez sur J'ai effectué le dépôt.",
    deposited: "J'ai effectué le dépôt",
    back: "⬅️ Retour au menu principal",
    notificationSent:
      "✅ Notification envoyée. Votre portefeuille sera crédité après vérification de la transaction.",
    backToMainMenu: "⬅️ Retour au menu principal",
  },

  es: {
    chooseNetwork: "Elige tu red de depósito.",
    enterAmount: "Introduce el importe que deseas depositar.",
    minimumDeposit: "Depósito mínimo: 20,00 $",
    noAddress:
      "No hay una dirección disponible para esta red. Contacta con soporte.",
    invalidAmount: "❌ Introduce un importe válido. Depósito mínimo: 20,00 $.",
    depositTitle: "Depósito de {network}",
    amount: "Cantidad",
    address: "Dirección de depósito",
    warning: "⚠️ Envía ÚNICAMENTE {network} a esta dirección.",
    instruction: "Después del pago, pulsa Ya he depositado.",
    deposited: "Ya he depositado",
    back: "⬅️ Volver al menú principal",
    notificationSent:
      "✅ Notificación enviada. Tu saldo se acreditará tras verificar la transacción.",
    backToMainMenu: "⬅️ Volver al menú principal",
  },

  de: {
    chooseNetwork: "Wähle dein Einzahlungsnetzwerk.",
    enterAmount: "Gib den gewünschten Einzahlungsbetrag ein.",
    minimumDeposit: "Mindesteinzahlung: 20,00 $",
    noAddress:
      "Für dieses Netzwerk ist derzeit keine Einzahlungsadresse verfügbar. Bitte kontaktiere den Support.",
    invalidAmount:
      "❌ Gib einen gültigen Betrag ein. Mindesteinzahlung: 20,00 $.",
    depositTitle: "{network}-Einzahlung",
    amount: "Betrag",
    address: "Einzahlungsadresse",
    warning: "⚠️ Sende NUR {network} an diese Adresse.",
    instruction: "Tippe nach der Zahlung auf Ich habe eingezahlt.",
    deposited: "Ich habe eingezahlt",
    back: "⬅️ Zurück zum Hauptmenü",
    notificationSent:
      "✅ Benachrichtigung gesendet. Dein Guthaben wird nach Überprüfung gutgeschrieben.",
    backToMainMenu: "⬅️ Zurück zum Hauptmenü",
  },

  zh: {
    chooseNetwork: "请选择您的充值网络。",
    enterAmount: "请输入您要充值的金额。",
    minimumDeposit: "最低充值金额：$20.00",
    noAddress: "当前网络暂无可用充值地址，请联系支持团队。",
    invalidAmount: "❌ 请输入有效金额。最低充值金额为 $20.00。",
    depositTitle: "{network} 充值",
    amount: "金额",
    address: "充值地址",
    warning: "⚠️ 请仅向此地址发送 {network}。",
    instruction: "付款完成后，请点击“我已充值”。",
    deposited: "我已充值",
    back: "⬅️ 返回主菜单",
    notificationSent: "✅ 已发送通知。交易验证完成后，您的钱包将获得相应余额。",
    backToMainMenu: "⬅️ 返回主菜单",
  },

  hi: {
    chooseNetwork: "अपना जमा नेटवर्क चुनें।",
    enterAmount: "जमा करने की राशि दर्ज करें।",
    minimumDeposit: "न्यूनतम जमा: $20.00",
    noAddress:
      "इस नेटवर्क के लिए अभी कोई जमा पता उपलब्ध नहीं है। कृपया सहायता टीम से संपर्क करें।",
    invalidAmount: "❌ मान्य राशि दर्ज करें। न्यूनतम जमा $20.00 है।",
    depositTitle: "{network} जमा",
    amount: "राशि",
    address: "जमा पता",
    warning: "⚠️ इस पते पर केवल {network} भेजें।",
    instruction: "भुगतान पूरा होने के बाद 'मैंने जमा कर दिया है' पर टैप करें।",
    deposited: "मैंने जमा कर दिया है",
    back: "⬅️ मुख्य मेनू पर वापस जाएँ",
    notificationSent:
      "✅ सूचना भेज दी गई है। लेन-देन की पुष्टि के बाद आपके वॉलेट में राशि जोड़ दी जाएगी।",
    backToMainMenu: "⬅️ मुख्य मेनू पर वापस जाएँ",
  },
};

export function translateDeposit(language, key, variables = {}) {
  const selectedLanguage = translations[language] ? language : "en";
  const template =
    translations[selectedLanguage][key] ?? translations.en[key] ?? key;

  return template.replace(/\{(\w+)\}/g, (match, name) =>
    String(variables[name] ?? match),
  );
}
