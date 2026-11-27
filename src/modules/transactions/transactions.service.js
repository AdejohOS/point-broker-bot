import { TransactionsRepository } from "./transactions.repository.js";

import {
  WALLET_TRANSACTION_TYPES,
  WALLET_ORDER_TYPES,
} from "../../utils/references.js";

const TRANSACTION_FILTERS = {
  all: null,

  credit: [
    WALLET_TRANSACTION_TYPES.ADMIN_CREDIT,
    WALLET_TRANSACTION_TYPES.DEPOSIT,
    WALLET_TRANSACTION_TYPES.ESCROW_RELEASE,
    WALLET_TRANSACTION_TYPES.ESCROW_REFUND,
    WALLET_ORDER_TYPES.ORDER_REFUND,
    "bonus",
  ],

  debit: [
    WALLET_TRANSACTION_TYPES.ADMIN_DEBIT,
    WALLET_TRANSACTION_TYPES.WITHDRAWAL,
    WALLET_TRANSACTION_TYPES.ESCROW_LOCK,
    WALLET_TRANSACTION_TYPES.ESCROW_PAYMENT,
    WALLET_ORDER_TYPES.ORDER_LOCK,
  ],

  escrow: [
    WALLET_TRANSACTION_TYPES.ESCROW_LOCK,
    WALLET_TRANSACTION_TYPES.ESCROW_RELEASE,
    WALLET_TRANSACTION_TYPES.ESCROW_PAYMENT,
    WALLET_TRANSACTION_TYPES.ESCROW_REFUND,
  ],

  shop: [
    WALLET_ORDER_TYPES.ORDER_LOCK,
    WALLET_ORDER_TYPES.ORDER_RELEASE,
    WALLET_ORDER_TYPES.ORDER_REFUND,
    WALLET_ORDER_TYPES.ORDER_RELEASE,
  ],
};

export class TransactionsService {
  static async getHistory(userId, page = 1, filter = "all") {
    const selectedFilter = TRANSACTION_FILTERS[filter]
      ? filter
      : filter === "all"
        ? "all"
        : null;

    if (!selectedFilter) {
      throw new Error("Invalid transaction filter.");
    }

    const limit = 5;
    const types = TRANSACTION_FILTERS[selectedFilter];

    return TransactionsRepository.findHistory(userId, page, limit, types).then(
      (result) => ({
        ...result,
        filter: selectedFilter,
      }),
    );
  }
}
