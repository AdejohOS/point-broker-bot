import { UserRepository } from "../user/user.repository.js";
import { AddressRepository } from "../address/address.repository.js";
import { WalletService } from "../wallet/wallet.service.js";
import { AdminRepository } from "./admin.repository.js";

export class AdminService {
  static async findUser(searchType, value) {
    if (searchType === "username") {
      return UserRepository.findByUsername(value);
    }

    if (searchType === "address") {
      const address = await AddressRepository.findByWalletAddress(value);

      if (!address) {
        return null;
      }

      return UserRepository.findById(address.assignedUserId);
    }

    return null;
  }
  static async creditWallet(state, adminTelegramId) {
    const admin = await UserRepository.findByTelegramId(adminTelegramId);

    if (!admin) {
      throw new Error("Admin user not found.");
    }

    if (!state.network) {
      throw new Error("Please select a deposit source.");
    }

    return WalletService.credit({
      userId: state.user.id,
      adminId: admin.id,
      amount: state.amount,
      source: state.network,
    });
  }
  static async debitWallet(state, adminTelegramId) {
    const admin = await UserRepository.findByTelegramId(adminTelegramId);

    if (!admin) {
      throw new Error("Admin user not found.");
    }

    if (typeof state.notes !== "string" || !state.notes.trim()) {
      throw new Error("A reason is required for wallet debits.");
    }

    return WalletService.debit({
      userId: state.user.id,
      adminId: admin.id,
      amount: state.amount,
      notes: state.notes.trim(),
    });
  }
  static async getStatistics() {
    return AdminRepository.getStatistics();
  }
}
