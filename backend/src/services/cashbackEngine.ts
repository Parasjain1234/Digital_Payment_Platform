import { prisma } from '../lib/prisma';

// import { Transaction, TransactionType, WalletTransactionType } from '@prisma/client';
import { Transaction, WalletTransactionType } from '@prisma/client';

import { NotificationService } from './notificationService';

export class CashbackEngine {
  /**
   * Processes a transaction and checks for eligible cashback rewards based on active campaigns.
   */
  static async processTransaction(transaction: Transaction) {
    // We only process SUCCESS transaction statuses
    if (transaction.status !== 'SUCCESS') return null;

    try {
      const userId = transaction.senderId || transaction.receiverId;
      if (!userId) return null;

      // Find active campaigns matching this transaction type
      const activeCampaigns = await prisma.cashbackCampaign.findMany({
        where: {
          type: transaction.type,
          isActive: true,
          minAmount: { lte: transaction.amount },
        },
      });

      if (activeCampaigns.length === 0) return null;

      let totalCashbackAwarded = 0;

      for (const campaign of activeCampaigns) {
        // Calculate eligible cashback
        let calculated = (transaction.amount * campaign.rate) / 100;
        if (calculated > campaign.maxCashback) {
          calculated = campaign.maxCashback;
        }

        if (calculated <= 0) continue;

        // Perform atomic update inside database transaction
        await prisma.$transaction(async (tx) => {
          // 1. Credit the cashback wallet
          const wallet = await tx.wallet.findUnique({ where: { userId } });
          if (wallet) {
            const updatedWallet = await tx.wallet.update({
              where: { id: wallet.id },
              data: {
                cashbackBalance: { increment: calculated },
              },
            });

            // 2. Create WalletTransaction log
            await tx.walletTransaction.create({
              data: {
                walletId: wallet.id,
                amount: calculated,
                type: WalletTransactionType.CREDIT,
                description: `Cashback for ${transaction.type} (${campaign.name})`,
                referenceId: transaction.id,
              },
            });

            // 3. Create CashbackHistory entry
            await tx.cashbackHistory.create({
              data: {
                userId,
                campaignId: campaign.id,
                transactionId: transaction.id,
                amount: calculated,
              },
            });

            // 4. Save balance history
            await tx.walletBalanceHistory.create({
              data: {
                walletId: wallet.id,
                balance: updatedWallet.balance,
                cashbackBalance: updatedWallet.cashbackBalance,
              },
            });

            // 5. Send Real-time notification
            await NotificationService.sendNotification(
              userId,
              'CASHBACK',
              `Congratulations! You earned ₹${calculated.toFixed(2)} cashback on your recent transaction of ₹${transaction.amount}.`
            );
          }
        });

        totalCashbackAwarded += calculated;
      }

      return totalCashbackAwarded;
    } catch (error) {
      console.error('Error processing cashback:', error);
      return null;
    }
  }
}
