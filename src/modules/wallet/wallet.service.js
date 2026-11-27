import { WalletRepository } from "./wallet.repository.js";
import { REFERENCES, generateReference } from "../../utils/references.js";
import { db } from "../../database/db.js";
import { WalletTransactionRepository } from "./wallet.transaction.repository.js";
import { DepositRepository } from "../deposit/deposit.repository.js";
import {
  WALLET_TRANSACTION_TYPES,
  WALLET_ORDER_TYPES,
} from "../../utils/references.js";

export class WalletService {
  static async getOrCreateWallet(userId) {
    return WalletRepository.create(userId);
  }

  static async getWallet(userId) {
    return WalletRepository.findByUserId(userId);
  }

  static formatUsd(cents) {
    const amount = Number(cents ?? 0);

    if (!Number.isSafeInteger(amount)) {
      throw new Error("Invalid or unsafe wallet amount");
    }

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount / 100);
  }

  static getTotalBalance(wallet) {
    return (
      BigInt(wallet.availableBalance) + BigInt(wallet.lockedBalance)
    ).toString();
  }
  static async credit({ userId, adminId, amount, source }) {
    return db.transaction(async (tx) => {
      const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

      if (!wallet) {
        throw new Error("Wallet not found");
      }

      if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid credit amount.");
      }

      if (!source || typeof source !== "string") {
        throw new Error("Please select a deposit source.");
      }

      const balanceBefore = wallet.availableBalance;
      const balanceAfter = balanceBefore + amount;

      await WalletRepository.updateBalance(
        tx,
        wallet.id,
        balanceAfter,
        wallet.lockedBalance,
      );

      const reference = generateReference(REFERENCES.ADMIN_CREDIT);

      await WalletTransactionRepository.create(tx, {
        walletId: wallet.id,
        userId,
        type: WALLET_TRANSACTION_TYPES.ADMIN_CREDIT,
        amount,
        balanceBefore,
        balanceAfter,
        reference,
        source,
        status: "completed",
        createdBy: adminId,
      });

      return WalletRepository.findByUserIdTx(tx, userId);
    });
  }

  static async debit({ userId, adminId, amount, notes }) {
    return db.transaction(async (tx) => {
      const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

      if (!wallet) {
        throw new Error("Wallet not found");
      }

      if (wallet.availableBalance < amount) {
        throw new Error("❌ Insufficient available balance");
      }

      if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid debit amount.");
      }

      const balanceBefore = wallet.availableBalance;
      const balanceAfter = balanceBefore - amount;

      await WalletRepository.updateBalance(
        tx,
        wallet.id,
        balanceAfter,
        wallet.lockedBalance,
      );

      const reference = generateReference(REFERENCES.ADMIN_DEBIT);

      await WalletTransactionRepository.create(tx, {
        walletId: wallet.id,
        userId,
        type: "admin_debit",
        amount,
        balanceBefore,
        balanceAfter,
        reference,
        status: "completed",
        notes,
        createdBy: adminId,
      });

      return WalletRepository.findByUserIdTx(tx, userId);
    });
  }
  static async lockWithdrawalFunds(tx, { userId, amount, reference, notes }) {
    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (wallet.availableBalance < amount) {
      throw new Error("❌ Insufficient balance.");
    }

    const balanceBefore = wallet.availableBalance;
    const balanceAfter = balanceBefore - amount;
    const lockedAfter = wallet.lockedBalance + amount;

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      balanceAfter,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      type: WALLET_TRANSACTION_TYPES.WITHDRAWAL,
      amount,
      balanceBefore,
      balanceAfter,
      reference: `${reference}-LOCK`,
      status: "pending",
      notes,
    });

    return true;
  }
  static async completeWithdrawal(tx, { userId, amount, reference, notes }) {
    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (wallet.lockedBalance < amount) {
      throw new Error("Locked balance is insufficient.");
    }

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      wallet.availableBalance,
      wallet.lockedBalance - amount,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      type: WALLET_TRANSACTION_TYPES.WITHDRAWAL,
      amount,
      balanceBefore: wallet.availableBalance,
      balanceAfter: wallet.availableBalance,
      reference: `${reference}-COMPLETE`,
      status: "completed",
      notes,
    });

    return true;
  }
  static async rejectWithdrawal(tx, { userId, amount, reference, notes }) {
    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (wallet.lockedBalance < amount) {
      throw new Error("Locked balance is insufficient.");
    }

    const availableAfter = wallet.availableBalance + amount;

    const lockedAfter = wallet.lockedBalance - amount;

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      availableAfter,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      type: WALLET_TRANSACTION_TYPES.WITHDRAWAL,
      amount,
      balanceBefore: wallet.availableBalance,
      balanceAfter: availableAfter,
      reference: `${reference}-REJECT`,
      status: "completed",
      notes,
    });

    return true;
  }

  static async lockFunds(tx, { userId, amount, reference, notes, escrowId }) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("Invalid escrow amount.");
    }

    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (wallet.availableBalance < amount) {
      throw new Error("❌ Insufficient balance.");
    }

    const balanceBefore = wallet.availableBalance;
    const balanceAfter = balanceBefore - amount;
    const lockedAfter = wallet.lockedBalance + amount;

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      balanceAfter,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      escrowId,
      type: WALLET_TRANSACTION_TYPES.ESCROW_LOCK,
      amount,
      balanceBefore,
      balanceAfter,
      reference,
      status: "completed",
      notes,
    });

    return WalletRepository.findByUserIdTx(tx, userId);
  }
  static async releaseLockedFunds(
    tx,
    { buyerId, sellerId, amount, reference, notes },
  ) {
    const userIds = [buyerId, sellerId].sort();
    const walletsByUserId = {};

    for (const userId of userIds) {
      walletsByUserId[userId] = await WalletRepository.findByUserIdForUpdate(
        tx,
        userId,
      );
    }

    const buyerWallet = walletsByUserId[buyerId];
    const sellerWallet = walletsByUserId[sellerId];

    if (!buyerWallet) {
      throw new Error("Buyer wallet not found.");
    }

    if (!sellerWallet) {
      throw new Error("Seller wallet not found.");
    }

    if (buyerWallet.lockedBalance < amount) {
      throw new Error("Locked balance is insufficient.");
    }

    // Remove locked funds from buyer
    await WalletRepository.updateBalance(
      tx,
      buyerWallet.id,
      buyerWallet.availableBalance,
      buyerWallet.lockedBalance - amount,
    );

    // Credit seller
    await WalletRepository.updateBalance(
      tx,
      sellerWallet.id,
      sellerWallet.availableBalance + amount,
      sellerWallet.lockedBalance,
    );

    // Buyer transaction
    await WalletTransactionRepository.create(tx, {
      walletId: buyerWallet.id,
      userId: buyerId,
      type: WALLET_TRANSACTION_TYPES.ESCROW_RELEASE,
      amount,
      balanceBefore: buyerWallet.availableBalance,
      balanceAfter: buyerWallet.availableBalance,
      reference: `${reference}-REL-BUYER`,
      status: "completed",
      notes,
    });

    // Seller transaction
    await WalletTransactionRepository.create(tx, {
      walletId: sellerWallet.id,
      userId: sellerId,
      type: WALLET_TRANSACTION_TYPES.ESCROW_PAYMENT,
      amount,
      balanceBefore: sellerWallet.availableBalance,
      balanceAfter: sellerWallet.availableBalance + amount,
      reference: `${reference}-REL-SELLER`,
      status: "completed",
      notes,
    });

    return true;
  }
  static async refundLockedFunds(tx, { buyerId, amount, reference, notes }) {
    const buyerWallet = await WalletRepository.findByUserIdForUpdate(
      tx,
      buyerId,
    );
    if (!buyerWallet) {
      throw new Error("Buyer wallet not found.");
    }

    if (buyerWallet.lockedBalance < amount) {
      throw new Error("Locked balance is insufficient.");
    }

    const availableAfter = buyerWallet.availableBalance + amount;

    const lockedAfter = buyerWallet.lockedBalance - amount;

    await WalletRepository.updateBalance(
      tx,
      buyerWallet.id,
      availableAfter,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: buyerWallet.id,

      userId: buyerId,

      type: WALLET_TRANSACTION_TYPES.ESCROW_REFUND,

      amount,

      balanceBefore: buyerWallet.availableBalance,

      balanceAfter: availableAfter,

      reference: `${reference}-REFUND`,

      status: "completed",

      notes,
    });

    return true;
  }

  static async lockOrderFunds(tx, { userId, amount, reference, notes }) {
    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    if (wallet.availableBalance < amount) {
      throw new Error("❌ Insufficient balance.");
    }

    const balanceBefore = Number(wallet.availableBalance);
    const lockedBalance = Number(wallet.lockedBalance);
    const transactionAmount = Number(amount);

    const balanceAfter = balanceBefore - transactionAmount;
    const lockedAfter = lockedBalance + transactionAmount;

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      balanceAfter,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      type: WALLET_ORDER_TYPES.ORDER_LOCK,
      amount,
      balanceBefore,
      balanceAfter,
      reference,
      status: "completed",
      notes,
    });

    return WalletRepository.findByUserIdTx(tx, userId);
  }

  static async releaseOrderFunds(tx, { userId, amount, reference, notes }) {
    const normalizedAmount = Number(amount);

    if (!Number.isSafeInteger(normalizedAmount) || normalizedAmount <= 0) {
      throw new Error("Invalid order amount for wallet release.");
    }

    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    const availableBalance = Number(wallet.availableBalance);
    const lockedBalance = Number(wallet.lockedBalance);

    if (lockedBalance < normalizedAmount) {
      throw new Error("Locked balance is insufficient.");
    }

    const lockedAfter = lockedBalance - normalizedAmount;

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      availableBalance,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      type: WALLET_ORDER_TYPES.ORDER_RELEASE,
      amount: normalizedAmount,
      balanceBefore: availableBalance,
      balanceAfter: availableBalance,
      reference,
      status: "completed",
      notes,
    });

    return true;
  }

  static async refundOrderFunds(tx, { userId, amount, reference, notes }) {
    const normalizedAmount = Number(amount);

    if (!Number.isSafeInteger(normalizedAmount) || normalizedAmount <= 0) {
      throw new Error("Invalid order amount for refund.");
    }

    const wallet = await WalletRepository.findByUserIdForUpdate(tx, userId);

    if (!wallet) {
      throw new Error("Wallet not found.");
    }

    const availableBalance = Number(wallet.availableBalance);
    const lockedBalance = Number(wallet.lockedBalance);

    if (lockedBalance < normalizedAmount) {
      throw new Error("Locked balance is insufficient.");
    }

    const availableAfter = availableBalance + normalizedAmount;
    const lockedAfter = lockedBalance - normalizedAmount;

    await WalletRepository.updateBalance(
      tx,
      wallet.id,
      availableAfter,
      lockedAfter,
    );

    await WalletTransactionRepository.create(tx, {
      walletId: wallet.id,
      userId,
      type: WALLET_ORDER_TYPES.ORDER_REFUND,
      amount: normalizedAmount,
      balanceBefore: availableBalance,
      balanceAfter: availableAfter,
      reference,
      status: "completed",
      notes,
    });

    return true;
  }
}
