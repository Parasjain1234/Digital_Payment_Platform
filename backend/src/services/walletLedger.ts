import { prisma } from '../lib/prisma';
import { TransactionType, TransactionStatus, WalletTransactionType } from '@prisma/client';

export class WalletLedger {
  /**
   * Generates a unique UPI-like transaction reference.
   */
  private static generateReference(): string {
    return 'PF' + Math.floor(100000000000 + Math.random() * 900000000000).toString();
  }

  /**
   * Adds money to a user's wallet.
   */
  static async addMoney(userId: string, amount: number, description: string = 'Added money to wallet') {
    if (amount <= 0) throw new Error('Amount must be positive');

    return await prisma.$transaction(async (tx) => {
      // 1. Get user's wallet
      let wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) {
        wallet = await tx.wallet.create({
          data: { userId, balance: 0.0, cashbackBalance: 0.0, monthlySavings: 0.0 },
        });
      }

      // 2. Create the core Transaction
      const ref = this.generateReference();
      const transaction = await tx.transaction.create({
        data: {
          reference: ref,
          receiverId: userId,
          amount,
          type: TransactionType.CREDIT,
          status: TransactionStatus.SUCCESS,
          description,
        },
      });

      // 3. Update wallet balance
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: amount } },
      });

      // 4. Create WalletTransaction ledger entry
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount,
          type: WalletTransactionType.CREDIT,
          description,
          referenceId: transaction.id,
        },
      });

      // 5. Save history
      await tx.walletBalanceHistory.create({
        data: {
          walletId: wallet.id,
          balance: updatedWallet.balance,
          cashbackBalance: updatedWallet.cashbackBalance,
        },
      });

      return { transaction, wallet: updatedWallet };
    });
  }

  /**
   * Withdraws money from user's wallet to a linked bank account.
   */
  static async withdrawMoney(userId: string, amount: number, description: string = 'Withdrew money to bank') {
    if (amount <= 0) throw new Error('Amount must be positive');

    return await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet || wallet.balance < amount) {
        throw new Error('Insufficient wallet balance');
      }

      // 1. Create Transaction record
      const ref = this.generateReference();
      const transaction = await tx.transaction.create({
        data: {
          reference: ref,
          senderId: userId,
          amount,
          type: TransactionType.DEBIT,
          status: TransactionStatus.SUCCESS,
          description,
        },
      });

      // 2. Update wallet balance
      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: amount } },
      });

      // 3. Create WalletTransaction ledger entry
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          amount,
          type: WalletTransactionType.DEBIT,
          description,
          referenceId: transaction.id,
        },
      });

      // 4. Record history
      await tx.walletBalanceHistory.create({
        data: {
          walletId: wallet.id,
          balance: updatedWallet.balance,
          cashbackBalance: updatedWallet.cashbackBalance,
        },
      });

      return { transaction, wallet: updatedWallet };
    });
  }

  /**
   * Performs P2P transfer between two users by sender user ID and receiver identifier (email or mobile).
   */
  static async transferMoney(
    senderId: string,
    receiverQuery: string,
    amount: number,
    description: string = 'P2P Transfer'
  ) {
    if (amount <= 0) throw new Error('Amount must be positive');

    return await prisma.$transaction(async (tx) => {
      // 1. Resolve receiver
      const receiver = await tx.user.findFirst({
        where: {
          OR: [{ email: receiverQuery }, { mobile: receiverQuery }],
        },
      });
      if (!receiver) throw new Error('Receiver not found');
      if (receiver.id === senderId) throw new Error('Cannot transfer to yourself');

      // 2. Get sender wallet
      const senderWallet = await tx.wallet.findUnique({ where: { userId: senderId } });
      if (!senderWallet || senderWallet.balance < amount) {
        throw new Error('Insufficient balance in wallet');
      }

      // 3. Get or create receiver wallet
      let receiverWallet = await tx.wallet.findUnique({ where: { userId: receiver.id } });
      if (!receiverWallet) {
        receiverWallet = await tx.wallet.create({
          data: { userId: receiver.id, balance: 0.0, cashbackBalance: 0.0, monthlySavings: 0.0 },
        });
      }

      // 4. Create main Transaction record
      const ref = this.generateReference();
      const transaction = await tx.transaction.create({
        data: {
          reference: ref,
          senderId,
          receiverId: receiver.id,
          amount,
          type: TransactionType.DEBIT, // Debit for sender, Credit for receiver (handled under Transaction record)
          status: TransactionStatus.SUCCESS,
          description,
        },
      });

      // 5. Decrement sender wallet
      const updatedSenderWallet = await tx.wallet.update({
        where: { id: senderWallet.id },
        data: {
          balance: { decrement: amount },
          monthlySavings: { increment: amount * 0.01 }, // Let's mock a savings boost rule: 1% of transaction amount saved
        },
      });

      // 6. Increment receiver wallet
      const updatedReceiverWallet = await tx.wallet.update({
        where: { id: receiverWallet.id },
        data: { balance: { increment: amount } },
      });

      // 7. Wallet Transaction logs
      await tx.walletTransaction.create({
        data: {
          walletId: senderWallet.id,
          amount,
          type: WalletTransactionType.DEBIT,
          description: `To ${receiver.name}: ${description}`,
          referenceId: transaction.id,
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: receiverWallet.id,
          amount,
          type: WalletTransactionType.CREDIT,
          description: `From ${updatedSenderWallet.userId === senderId ? 'PayFlow User' : 'Transfer'}: ${description}`,
          referenceId: transaction.id,
        },
      });

      // 8. Wallet Balance History
      await tx.walletBalanceHistory.create({
        data: {
          walletId: senderWallet.id,
          balance: updatedSenderWallet.balance,
          cashbackBalance: updatedSenderWallet.cashbackBalance,
        },
      });

      await tx.walletBalanceHistory.create({
        data: {
          walletId: receiverWallet.id,
          balance: updatedReceiverWallet.balance,
          cashbackBalance: updatedReceiverWallet.cashbackBalance,
        },
      });

      return { transaction, senderWallet: updatedSenderWallet, receiverWallet: updatedReceiverWallet, receiverName: receiver.name };
    });
  }
}
