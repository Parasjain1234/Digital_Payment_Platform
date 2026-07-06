import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { KYCStatus, TransactionStatus, TransactionType } from '@prisma/client';
import { NotificationService } from '../services/notificationService';
import { z } from 'zod';

export class AdminController {
  /**
   * Fetch admin KPI dashboard metrics.
   */
  static async getDashboardMetrics(_req: Request, res: Response) {
    try {
      const [
        totalUsers,
        pendingKyc,
        totalTxns,
        volumeAgg,
        cashbackAgg,
        activeCampaigns,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.kYC.count({ where: { status: KYCStatus.PENDING } }),
        prisma.transaction.count(),
        prisma.transaction.aggregate({
          where: { status: TransactionStatus.SUCCESS },
          _sum: { amount: true },
        }),
        prisma.cashbackHistory.aggregate({
          _sum: { amount: true },
        }),
        prisma.cashbackCampaign.count({ where: { isActive: true } }),
      ]);

      return res.status(200).json({
        totalUsers,
        pendingKyc,
        totalTransactions: totalTxns,
        totalVolume: volumeAgg._sum.amount || 0.0,
        totalCashbackGiven: cashbackAgg._sum.amount || 0.0,
        activeCampaigns,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve admin metrics' });
    }
  }

  /**
   * Get pending KYC requests.
   */
  static async getPendingKYC(_req: Request, res: Response) {
    try {
      const pendingList = await prisma.kYC.findMany({
        where: { status: KYCStatus.PENDING },
        include: {
          user: { select: { id: true, name: true, email: true, mobile: true } },
        },
      });

      return res.status(200).json({ pendingKyc: pendingList });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve pending KYC requests' });
    }
  }

  /**
   * Approve/Reject user KYC submission.
   */
  static async handleKYCDecision(req: Request, res: Response) {
    try {
      const schema = z.object({
        kycId: z.string().uuid(),
        status: z.enum([KYCStatus.APPROVED, KYCStatus.REJECTED]),
        remarks: z.string().optional(),
      });

      const { kycId, status, remarks } = schema.parse(req.body);

      const kyc = await prisma.kYC.findUnique({
        where: { id: kycId },
      });

      if (!kyc) {
        return res.status(404).json({ message: 'KYC application not found' });
      }

      await prisma.$transaction(async (tx) => {
        // Update KYC status
        await tx.kYC.update({
          where: { id: kycId },
          data: { status, remarks },
        });

        // Update User status
        await tx.user.update({
          where: { id: kyc.userId },
          data: { kycStatus: status },
        });

        // Send alert
        const message = status === KYCStatus.APPROVED
          ? 'Congratulations! Your PayFlow KYC has been approved. Enjoy unlimited transactions!'
          : `Oops! Your KYC request was rejected. Reason: ${remarks || 'Invalid documents'}. Please try uploading again.`;

        await NotificationService.sendNotification(kyc.userId, status === KYCStatus.APPROVED ? 'SUCCESS' : 'FAILED', message);
      });

      return res.status(200).json({ message: `KYC status updated to ${status}` });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: 'Failed to update KYC status' });
    }
  }

  /**
   * Create a new Cashback campaign.
   */
  static async createCampaign(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(3),
        description: z.string().min(5),
        type: z.enum([TransactionType.DEBIT, TransactionType.RECHARGE, TransactionType.BILL_PAYMENT]),
        minAmount: z.number().nonnegative(),
        rate: z.number().positive(),
        maxCashback: z.number().positive(),
      });

      const validated = schema.parse(req.body);

      const campaign = await prisma.cashbackCampaign.create({
        data: validated,
      });

      // Broadcast an admin announcement about new campaign
      await NotificationService.sendAnnouncement(`New Campaign: ${validated.name}! Get ${validated.rate}% cashback on ${validated.type.toLowerCase()}s!`);

      return res.status(201).json({ message: 'Campaign created successfully', campaign });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: 'Failed to create campaign' });
    }
  }

  /**
   * List all campaigns.
   */
  static async getCampaigns(_req: Request, res: Response) {
    try {
      const campaigns = await prisma.cashbackCampaign.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return res.status(200).json({ campaigns });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve campaigns' });
    }
  }

  /**
   * Toggle campaign state.
   */
  static async toggleCampaign(_req: Request, res: Response) {
    try {
      const { id } = _req.params;
      const { isActive } = _req.body;

      const updated = await prisma.cashbackCampaign.update({
        where: { id },
        data: { isActive: !!isActive },
      });

      return res.status(200).json({ message: `Campaign state updated successfully`, campaign: updated });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to update campaign state' });
    }
  }

  /**
   * List users.
   */
  static async getUsers(_req: Request, res: Response) {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          name: true,
          email: true,
          mobile: true,
          role: true,
          kycStatus: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.status(200).json({ users });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve users list' });
    }
  }
}  
