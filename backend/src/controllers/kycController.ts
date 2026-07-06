import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { KYCStatus } from '@prisma/client';
import { NotificationService } from '../services/notificationService';

export class KYCController {
  /**
   * Submit KYC details.
   */
  static async submitKYC(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const schema = z.object({
        govIdType: z.enum(['PAN', 'AADHAAR']),
        govIdNumber: z.string().min(5, 'Invalid Document Number'),
        idImageUrl: z.string().url('ID Image URL must be valid'),
        selfieImageUrl: z.string().url('Selfie URL must be valid'),
      });

      const validated = schema.parse(req.body);

      // Check if user already submitted KYC
      const existing = await prisma.kYC.findUnique({
        where: { userId: req.user.id },
      });

      if (existing && existing.status === KYCStatus.APPROVED) {
        return res.status(400).json({ message: 'KYC is already approved' });
      }

      const kyc = await prisma.kYC.upsert({
        where: { userId: req.user.id },
        update: {
          govIdType: validated.govIdType,
          govIdNumber: validated.govIdNumber,
          idImageUrl: validated.idImageUrl,
          selfieImageUrl: validated.selfieImageUrl,
          status: KYCStatus.PENDING,
        },
        create: {
          userId: req.user.id,
          govIdType: validated.govIdType,
          govIdNumber: validated.govIdNumber,
          idImageUrl: validated.idImageUrl,
          selfieImageUrl: validated.selfieImageUrl,
          status: KYCStatus.PENDING,
        },
      });

      // Update User KYCStatus
      await prisma.user.update({
        where: { id: req.user.id },
        data: { kycStatus: KYCStatus.PENDING },
      });

      await NotificationService.sendNotification(
        req.user.id,
        'SUCCESS',
        'Your KYC documents have been submitted and are under review.'
      );

      return res.status(200).json({ message: 'KYC submitted successfully', kyc });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error(error);
      return res.status(500).json({ message: 'KYC submission failed' });
    }
  }

  /**
   * Get KYC details for active user.
   */
  static async getKYCDetails(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const kyc = await prisma.kYC.findUnique({
        where: { userId: req.user.id },
      });

      if (!kyc) {
        return res.status(404).json({ message: 'No KYC documents submitted yet' });
      }

      return res.status(200).json({ kyc });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve KYC details' });
    }
  }
}
