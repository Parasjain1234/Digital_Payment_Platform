import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { TransactionType, TransactionStatus, WalletTransactionType, BillCategory } from '@prisma/client';
import { NotificationService } from '../services/notificationService';
import { CashbackEngine } from '../services/cashbackEngine';

export class GeneralController {
  /**
   * Recharge Mobile plans.
   */
  static async mobileRecharge(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const schema = z.object({
        operator: z.string().min(2, 'Operator is required'),
        phoneNumber: z.string().length(10, 'Phone number must be 10 digits'),
        planAmount: z.number().positive('Plan amount must be positive'),
      });

      const { operator, phoneNumber, planAmount } = schema.parse(req.body);

      // Debit Wallet & record Transaction
      const result = await prisma.$transaction(async (tx) => {
        const wallet = await tx.wallet.findUnique({ where: { userId: req.user!.id } });
        if (!wallet || wallet.balance < planAmount) {
          throw new Error('Insufficient wallet balance');
        }

        // 1. Core Transaction
        const ref = 'RECH' + Math.floor(100000000000 + Math.random() * 900000000000).toString();
        const transaction = await tx.transaction.create({
          data: {
            reference: ref,
            senderId: req.user!.id,
            amount: planAmount,
            type: TransactionType.RECHARGE,
            status: TransactionStatus.SUCCESS,
            description: `Mobile Recharge for ${operator} number: ${phoneNumber}`,
          },
        });

        // 2. Update wallet balance
        const updated = await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { decrement: planAmount } },
        });

        // 3. Create WalletTransaction log
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            amount: planAmount,
            type: WalletTransactionType.DEBIT,
            description: `Mobile Recharge (${operator})`,
            referenceId: transaction.id,
          },
        });

        // 4. Record RechargeHistory
        const recharge = await tx.rechargeHistory.create({
          data: {
            userId: req.user!.id,
            operator,
            phoneNumber,
            planAmount,
            status: TransactionStatus.SUCCESS,
            transactionId: transaction.id,
          },
        });

        // 5. Save history
        await tx.walletBalanceHistory.create({
          data: {
            walletId: wallet.id,
            balance: updated.balance,
            cashbackBalance: updated.cashbackBalance,
          },
        });

        return { transaction, wallet: updated, recharge };
      });

      // Notify
      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        `Recharge of ₹${planAmount} on mobile ${phoneNumber} was successful.`
      );

      // Evaluate cashback
      const cashbackEarned = await CashbackEngine.processTransaction(result.transaction);

      return res.status(200).json({
        message: 'Recharge successful',
        balance: result.wallet.balance,
        recharge: result.recharge,
        cashbackEarned,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: (error as Error).message || 'Recharge failed' });
    }
  }

  /**
   * Pay Utility Bills (Electricity, Water, Gas, etc).
   */
  static async payBill(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const schema = z.object({
        category: z.nativeEnum(BillCategory),
        consumerNumber: z.string().min(4, 'Consumer number is required'),
        amount: z.number().positive('Bill amount must be positive'),
      });

      const { category, consumerNumber, amount } = schema.parse(req.body);

      // Debit wallet & record Transaction
      const result = await prisma.$transaction(async (tx) => {
        const wallet = await tx.wallet.findUnique({ where: { userId: req.user!.id } });
        if (!wallet || wallet.balance < amount) {
          throw new Error('Insufficient wallet balance');
        }

        // 1. Transaction record
        const ref = 'BILL' + Math.floor(100000000000 + Math.random() * 900000000000).toString();
        const transaction = await tx.transaction.create({
          data: {
            reference: ref,
            senderId: req.user!.id,
            amount,
            type: TransactionType.BILL_PAYMENT,
            status: TransactionStatus.SUCCESS,
            description: `${category} Bill Payment. Consumer: ${consumerNumber}`,
          },
        });

        // 2. Update wallet
        const updated = await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { decrement: amount } },
        });

        // 3. Ledger entry
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            amount,
            type: WalletTransactionType.DEBIT,
            description: `${category} Bill Payment`,
            referenceId: transaction.id,
          },
        });

        // 4. Record BillPayment entry
        const bill = await tx.billPayment.create({
          data: {
            userId: req.user!.id,
            category,
            consumerNumber,
            amount,
            status: TransactionStatus.SUCCESS,
            transactionId: transaction.id,
          },
        });

        // 5. Balance history
        await tx.walletBalanceHistory.create({
          data: {
            walletId: wallet.id,
            balance: updated.balance,
            cashbackBalance: updated.cashbackBalance,
          },
        });

        return { transaction, wallet: updated, bill };
      });

      // Notify
      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        `${category} bill payment of ₹${amount} was successful.`
      );

      // Evaluate cashback
      const cashbackEarned = await CashbackEngine.processTransaction(result.transaction);

      return res.status(200).json({
        message: 'Bill payment successful',
        balance: result.wallet.balance,
        bill: result.bill,
        cashbackEarned,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: (error as Error).message || 'Bill payment failed' });
    }
  }

  /**
   * Fetch spending analytics for graph rendering.
   */
  static async getSpendingAnalytics(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      // 1. Spends grouped by category / type
      const spendsByType = await prisma.transaction.groupBy({
        by: ['type'],
        where: {
          senderId: req.user.id,
          status: TransactionStatus.SUCCESS,
        },
        _sum: { amount: true },
      });

      // 2. Spends monthly trend (last 6 months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const recentTxns = await prisma.transaction.findMany({
        where: {
          OR: [
            { senderId: req.user.id },
            { receiverId: req.user.id },
          ],
          status: TransactionStatus.SUCCESS,
          createdAt: { gte: sixMonthsAgo },
        },
        select: {
          amount: true,
          type: true,
          senderId: true,
          createdAt: true,
        },
      });

      // Format trends dynamically by month (e.g. "Jan", "Feb")
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthlyTrends: Record<string, { month: string; spends: number; cashback: number }> = {};

      // Initialize last 6 months
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        const mName = months[d.getMonth()];
        monthlyTrends[mName] = { month: mName, spends: 0, cashback: 0 };
      }

      recentTxns.forEach((tx) => {
        const mName = months[tx.createdAt.getMonth()];
        if (monthlyTrends[mName]) {
          if (tx.senderId === req.user!.id) {
            monthlyTrends[mName].spends += tx.amount;
          }
        }
      });

      // Retrieve cashback earnings
      const cashbacks = await prisma.cashbackHistory.findMany({
        where: { userId: req.user.id, createdAt: { gte: sixMonthsAgo } },
        select: { amount: true, createdAt: true },
      });

      cashbacks.forEach((cb) => {
        const mName = months[cb.createdAt.getMonth()];
        if (monthlyTrends[mName]) {
          monthlyTrends[mName].cashback += cb.amount;
        }
      });

      return res.status(200).json({
        categorySpends: spendsByType.map((item) => ({
          category: item.type,
          amount: item._sum.amount || 0,
        })),
        monthlyTrends: Object.values(monthlyTrends),
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve analytics' });
    }
  }

  /**
   * Fetch active offers.
   */
  static async getOffers(_req: Request, res: Response) {
    try {
      const offers = await prisma.offer.findMany({
        where: { expiryDate: { gte: new Date() } },
      });
      return res.status(200).json({ offers });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve offers' });
    }
  }

  /**
   * Fetch rewards (scratch cards & achievements) for active user.
   */
  static async getRewards(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const [rewards, cashbackHist] = await Promise.all([
        prisma.reward.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } }),
        prisma.cashbackHistory.findMany({ where: { userId: req.user.id } }),
      ]);

      const totalRewards = rewards.length;
      const totalCashback = cashbackHist.reduce((acc, curr) => acc + curr.amount, 0);

      return res.status(200).json({
        rewards,
        stats: {
          totalRewards,
          totalCashback,
        },
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve rewards' });
    }
  }

  /**
   * Fetch notifications.
   */
  static async getNotifications(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const notifications = await prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 30,
      });

      return res.status(200).json({ notifications });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve notifications' });
    }
  }

  /**
   * Mark all notifications as read.
   */
  static async markNotificationsRead(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      await prisma.notification.updateMany({
        where: { userId: req.user.id, read: false },
        data: { read: true },
      });

      return res.status(200).json({ message: 'Notifications marked as read' });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to update notifications status' });
    }
  }

  /**
   * Fetch referral status code & list of referees.
   */
  static async getReferrals(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { referralCode: true },
      });

      const referrals = await prisma.referral.findMany({
        where: { referrerId: req.user.id },
        include: {
          referee: { select: { name: true, mobile: true, kycStatus: true, createdAt: true } },
        },
        orderBy: { createdAt: 'desc' },
      });

      const successfulReferrals = referrals.filter((r) => r.status === TransactionStatus.SUCCESS);
      const totalEarnings = successfulReferrals.reduce((sum, r) => sum + r.amount, 0);

      return res.status(200).json({
        referralCode: user?.referralCode || '',
        referrals,
        summary: {
          invitedCount: referrals.length,
          activeCount: successfulReferrals.length,
          earnings: totalEarnings,
        },
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve referrals' });
    }
  }
}
