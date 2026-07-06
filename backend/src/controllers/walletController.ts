import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { WalletLedger } from '../services/walletLedger';
import { CashbackEngine } from '../services/cashbackEngine';
import { ReferralService } from '../services/referralService';
import { NotificationService } from '../services/notificationService';

export class WalletController {
  /**
   * Fetch user's wallet details.
   */
  static async getBalance(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      let wallet = await prisma.wallet.findUnique({
        where: { userId: req.user.id },
      });

      if (!wallet) {
        wallet = await prisma.wallet.create({
          data: {
            userId: req.user.id,
            balance: 0.0,
            cashbackBalance: 0.0,
            monthlySavings: 0.0,
          },
        });
      }

      return res.status(200).json({ wallet });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve wallet balance' });
    }
  }

  /**
   * Deposit money.
   */
  static async addMoney(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
      const schema = z.object({
        amount: z.number().positive('Deposit amount must be positive'),
        description: z.string().optional(),
      });

      const { amount, description } = schema.parse(req.body);

      const result = await WalletLedger.addMoney(req.user.id, amount, description);

      // Trigger notification
      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        `Successfully added ₹${amount.toFixed(2)} to your wallet.`
      );

      return res.status(200).json({
        message: 'Money added successfully',
        balance: result.wallet.balance,
        transaction: result.transaction,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: (error as Error).message || 'Failed to deposit money' });
    }
  }

  /**
   * Withdraw money.
   */
  static async withdrawMoney(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
      const schema = z.object({
        amount: z.number().positive('Withdraw amount must be positive'),
        description: z.string().optional(),
      });

      const { amount, description } = schema.parse(req.body);

      const result = await WalletLedger.withdrawMoney(req.user.id, amount, description);

      // Trigger notification
      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        `Successfully withdrew ₹${amount.toFixed(2)} to your bank account.`
      );

      return res.status(200).json({
        message: 'Withdrawal successful',
        balance: result.wallet.balance,
        transaction: result.transaction,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: (error as Error).message || 'Failed to withdraw money' });
    }
  }

  /**
   * P2P Transfer.
   */
  static async transferMoney(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const schema = z.object({
        receiverQuery: z.string().min(1, 'Receiver email or mobile is required'),
        amount: z.number().positive('Transfer amount must be positive'),
        description: z.string().optional(),
      });

      const { receiverQuery, amount, description } = schema.parse(req.body);

      const result = await WalletLedger.transferMoney(req.user.id, receiverQuery, amount, description);

      // Trigger socket/in-app notification for receiver
      await NotificationService.sendNotification(
        result.receiverWallet.userId,
        'SUCCESS',
        `You received ₹${amount.toFixed(2)} from ${req.user.name} (${req.user.mobile}).`
      );

      // Trigger notifications for sender
      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        `Transfer of ₹${amount.toFixed(2)} to ${result.receiverName} was successful.`
      );

      // 1. Process Cashback Engine
      const cashbackEarned = await CashbackEngine.processTransaction(result.transaction);

      // 2. Process Referral Rewards (if this is sender's first txn)
      await ReferralService.processFirstTransactionReward(req.user.id);

      return res.status(200).json({
        message: 'Transfer successful',
        balance: result.senderWallet.balance,
        transaction: result.transaction,
        cashbackEarned,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: (error as Error).message || 'Transfer failed' });
    }
  }

  /**
   * Fetch connected bank accounts.
   */
  static async getBankAccounts(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const bankAccounts = await prisma.bankAccount.findMany({
        where: { userId: req.user.id },
      });

      return res.status(200).json({ bankAccounts });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve bank accounts' });
    }
  }

  /**
   * Link a new mock bank account.
   */
  static async linkBankAccount(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const schema = z.object({
        bankName: z.string().min(2, 'Bank name is required'),
        accountNumber: z.string().min(8, 'Account number must be at least 8 digits'),
        ifscCode: z.string().length(11, 'IFSC code must be 11 characters'),
      });

      const validated = schema.parse(req.body);

      // Check if this user already has this account number
      const existing = await prisma.bankAccount.findFirst({
        where: { userId: req.user.id, accountNumber: validated.accountNumber },
      });

      if (existing) {
        return res.status(400).json({ message: 'This bank account is already linked' });
      }

      // Check if primary account already exists
      const primaryExists = await prisma.bankAccount.findFirst({
        where: { userId: req.user.id, isPrimary: true },
      });

      const bankAccount = await prisma.bankAccount.create({
        data: {
          userId: req.user.id,
          bankName: validated.bankName,
          accountNumber: validated.accountNumber,
          ifscCode: validated.ifscCode,
          isPrimary: !primaryExists, // Set as primary if it is their first bank account
        },
      });

      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        `Linked ${validated.bankName} account XXXXXX${validated.accountNumber.slice(-4)} successfully.`
      );

      return res.status(201).json({ message: 'Bank account linked successfully', bankAccount });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: 'Failed to link bank account' });
    }
  }
}
