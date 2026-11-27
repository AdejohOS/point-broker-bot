import { formatMoney, fromMinorUnits } from "../../utils/money.js";

const transactionLabels = {
  admin_credit: "Wallet Credit",
  admin_debit: "Wallet Debit",
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  escrow_lock: "Escrow Funds Locked",
  escrow_release: "Escrow Payment Released",
  escrow_payment: "Escrow Payment",
  escrow_refund: "Escrow Refund",
  order_lock: "Shop Purchase",
  order_release: "Shop Payment Released",
  order_refund: "Shop Refund",
  bonus: "Bonus Credit",
};

const filterLabels = {
  all: "All Transactions",
  credit: "Credits",
  debit: "Debits",
  escrow: "Escrow",
  shop: "Shop",
};

function transactionLabel(type) {
  return transactionLabels[type] || type.replaceAll("_", " ");
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function transactionsMessage(result) {
  const { transactions, page, totalPages, total, filter } = result;

  const lines = [
    "📜 <b>Transaction History</b>",
    "",
    `Category: <b>${filterLabels[filter]}</b>`,
    `Total Transactions: ${total}`,
    "",
  ];

  if (!transactions.length) {
    lines.push("You don't have transactions yet.");
  } else {
    transactions.forEach((transaction, index) => {
      const amount = `$${formatMoney(fromMinorUnits(transaction.amount))}`;

      lines.push(
        `<b>${index + 1}. ${transactionLabel(transaction.type)}</b>`,
        `💰 Amount: ${amount}`,
        `📌 Status: ${transaction.status}`,
        `📅 Date: ${formatDate(transaction.createdAt)}`,
      );

      if (transaction.source) {
        lines.push(`🌐 Source: ${transaction.source}`);
      }

      if (transaction.reference) {
        lines.push(`🔖 Reference: <code>${transaction.reference}</code>`);
      }

      lines.push("");
    });
  }

  lines.push(`Page ${page} of ${Math.max(totalPages, 1)}`);

  return lines.join("\n");
}
