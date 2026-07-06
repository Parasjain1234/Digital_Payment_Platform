import { prisma } from '../lib/prisma';
import { TransactionStatus, WalletTransactionType } from '@prisma/client';
import { NotificationService } from './notificationService';

export class ReferralService {
  /**
   * Generates a unique referral code.
   */
  static generateCode(name: string): string {
    const cleanName = name.replace(/\s+/g, '').toUpperCase().slice(0, 5);
    const rand = Math.floor(1000 + Math.random() * 9000).toString();
    return `${cleanName}${rand}`;
  }

  /**
   * Registers referral relationship between referrer and referee.
   */
  static async linkReferral(refereeId: string, referralCode: string) {
    try {
      const referrer = await prisma.user.findUnique({
        where: { referralCode },
      });

      if (!referrer) return null;
      if (referrer.id === refereeId) return null;

      // Link referredBy on the user
      await prisma.user.update({
        where: { id: refereeId },
        data: { referredById: referrer.id },
      });

      // Create a pending Referral record
      const referral = await prisma.referral.create({
        data: {
          referrerId: referrer.id,
          refereeId,
          amount: 50.0,
          status: TransactionStatus.PENDING,
        },
      });

      return referral;
    } catch (error) {
      console.error('Failed to link referral:', error);
      return null;
    }
  }

  /**
   * Processes payouts if this is the referee's first successful spending transaction.
   */
  static async processFirstTransactionReward(refereeId: string) {
    try {
      // 1. Check if user was referred
      const referee = await prisma.user.findUnique({
        where: { id: refereeId },
        include: { referredBy: true },
      });

      if (!referee || !referee.referredById) return;

      // 2. Check if this is indeed the first debit transaction of amount >= ₹100
      const txCount = await prisma.transaction.count({
        where: {
          senderId: refereeId,
          status: TransactionStatus.SUCCESS,
        },
      });

      // We trigger only when they complete their first transaction
      if (txCount !== 1) return;

      const latestTx = await prisma.transaction.findFirst({
        where: {
          senderId: refereeId,
          status: TransactionStatus.SUCCESS,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!latestTx || latestTx.amount < 100.0) return; // Must be >= ₹100

      // 3. Find the pending referral record
      const referral = await prisma.referral.findUnique({
        where: {
          referrerId_refereeId: {
            referrerId: referee.referredById,
            refereeId: refereeId,
          },
        },
      });

      if (!referral || referral.status !== TransactionStatus.PENDING) return;

      // 4. Atomic payout of ₹50 to both referrer and referee
      await prisma.$transaction(async (tx) => {
        // Payout to referrer
        const referrerWallet = await tx.wallet.findUnique({ where: { userId: referee.referredById! } });
        if (referrerWallet) {
          const updated = await tx.wallet.update({
            where: { id: referrerWallet.id },
            data: { balance: { increment: 50.0 } },
          });

          await tx.walletTransaction.create({
            data: {
              walletId: referrerWallet.id,
              amount: 50.0,
              type: WalletTransactionType.CREDIT,
              description: `Referral Bonus: Joined friend ${referee.name}`,
            },
          });

          await tx.walletBalanceHistory.create({
            data: {
              walletId: referrerWallet.id,
              balance: updated.balance,
              cashbackBalance: updated.cashbackBalance,
            },
          });
        }

        // Payout to referee (friend)
        const refereeWallet = await tx.wallet.findUnique({ where: { userId: refereeId } });
        if (refereeWallet) {
          const updated = await tx.wallet.update({
            where: { id: refereeWallet.id },
            data: { balance: { increment: 50.0 } },
          });

          await tx.walletTransaction.create({
            data: {
              walletId: refereeWallet.id,
              amount: 50.0,
              type: WalletTransactionType.CREDIT,
              description: 'Referral Sign-Up Bonus',
            },
          });

          await tx.walletBalanceHistory.create({
            data: {
              walletId: refereeWallet.id,
              balance: updated.balance,
              cashbackBalance: updated.cashbackBalance,
            },
          });
        }

        // Update Referral status
        await tx.referral.update({
          where: { id: referral.id },
          data: { status: TransactionStatus.SUCCESS },
        });

        // Notifications
        await NotificationService.sendNotification(
          referee.referredById!,
          'REFERRAL',
          `You earned a ₹50 Referral Bonus as your friend ${referee.name} completed their first transaction!`
        );

        await NotificationService.sendNotification(
          refereeId,
          'REFERRAL',
          'You earned a ₹50 Referral Bonus for completing your first transaction of ₹100+!'
        );
      });

      console.log(`Successfully processed referral bonuses for referee: ${referee.name} and referrer: ${referee.referredBy?.name}`);
    } catch (error) {
      console.error('Error processing referral reward:', error);
    }
  }
}
