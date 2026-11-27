import { WalletTransactionRepository } from "../wallet/wallet-transaction.repository.js";

export class TransactionsRepository {
  static async findHistory(userId, page, limit, types) {
    return WalletTransactionRepository.findByUserIdPaginated(
      userId,
      page,
      limit,
      types,
    );
  }
}
