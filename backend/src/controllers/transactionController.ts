import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { TransactionType, TransactionStatus } from '@prisma/client';

export class TransactionController {
  /**
   * List transactions for the authenticated user with filters, sorting, and pagination.
   */
  static async getTransactions(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      const {
        type,
        status,
        search,
        startDate,
        endDate,
        sortBy = 'createdAt',
        order = 'desc',
        page = '1',
        limit = '10',
      } = req.query;

      const pageNum = parseInt(page as string) || 1;
      const limitNum = parseInt(limit as string) || 10;
      const skip = (pageNum - 1) * limitNum;

      // Build filter criteria
      const filter: any = {
        OR: [
          { senderId: req.user.id },
          { receiverId: req.user.id },
        ],
      };

      // Filter by type
      if (type) {
        filter.type = type as TransactionType;
      }

      // Filter by status
      if (status) {
        filter.status = status as TransactionStatus;
      }

      // Filter by Date Range
      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) {
          filter.createdAt.gte = new Date(startDate as string);
        }
        if (endDate) {
          filter.createdAt.lte = new Date(endDate as string);
        }
      }

      // Filter by Search Query (e.g. description)
      if (search) {
        filter.description = {
          contains: search as string,
          mode: 'insensitive',
        };
      }

      // Query database
      const [transactions, totalCount] = await Promise.all([
        prisma.transaction.findMany({
          where: filter,
          orderBy: {
            [sortBy as string]: order as 'asc' | 'desc',
          },
          skip,
          take: limitNum,
          include: {
            sender: { select: { id: true, name: true, mobile: true, email: true } },
            receiver: { select: { id: true, name: true, mobile: true, email: true } },
          },
        }),
        prisma.transaction.count({ where: filter }),
      ]);

      return res.status(200).json({
        transactions,
        pagination: {
          totalCount,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(totalCount / limitNum),
        },
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve transactions' });
    }
  }

  /**
   * Retrieve details of a single transaction.
   */
  static async getTransactionDetails(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
      const { id } = req.params;

      const txn = await prisma.transaction.findUnique({
        where: { id },
        include: {
          sender: { select: { id: true, name: true, mobile: true, email: true } },
          receiver: { select: { id: true, name: true, mobile: true, email: true } },
          cashbackHistory: true,
        },
      });

      if (!txn) {
        return res.status(404).json({ message: 'Transaction not found' });
      }

      // Verify user has access to this transaction
      if (txn.senderId !== req.user.id && txn.receiverId !== req.user.id) {
        return res.status(403).json({ message: 'Access denied' });
      }

      return res.status(200).json({ transaction: txn });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to retrieve transaction details' });
    }
  }

  /**
   * Exports the user's transactions in CSV format.
   */
  static async exportCSV(req: Request, res: Response) {
    try {
      if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

      // Fetch all user transactions
      const txns = await prisma.transaction.findMany({
        where: {
          OR: [
            { senderId: req.user.id },
            { receiverId: req.user.id },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });

      // Construct CSV
      let csvContent = 'Transaction ID,Reference,Amount,Type,Status,Description,Date\n';
      for (const t of txns) {
        const dateStr = t.createdAt.toISOString().replace(/T/, ' ').replace(/\..+/, '');
        csvContent += `"${t.id}","${t.reference}",${t.amount},"${t.type}","${t.status}","${t.description.replace(/"/g, '""')}","${dateStr}"\n`;
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=payflow_transactions_${req.user.id}.csv`);
      return res.status(200).send(csvContent);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Failed to export CSV' });
    }
  }
}


