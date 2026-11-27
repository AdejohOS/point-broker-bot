import { UserService } from "../user/user.service.js";
import { WalletService } from "../wallet/wallet.service.js";
import { EscrowRatingRepository } from "../escrow/escrow.rating.repository.js";

import { EscrowRepository } from "../escrow/escrow.repository.js";

export class ProfileService {
  static async getProfile(telegramUser) {
    const user = await UserService.registerTelegramUser(telegramUser);
    const wallet = await WalletService.getOrCreateWallet(user.id);
    const ratingSummary = await EscrowRatingRepository.getSummary(user.id);
    const totalDeals = await EscrowRepository.countUserDeals(user.id);

    return {
      user,
      wallet,
      ratingSummary,
      totalDeals,
      language: user.preferredLanguage || "en",
    };
  }
}
