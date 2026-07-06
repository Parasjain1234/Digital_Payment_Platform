import { WalletLedger } from '../src/services/walletLedger';
import { prisma } from '../src/lib/prisma';

// Mock Prisma Client
jest.mock('../src/lib/prisma', () => ({
  prisma: {
    $transaction: jest.fn(),
  },
}));

describe('WalletLedger Service tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should throw an error for non-positive addMoney amount', async () => {
    await expect(WalletLedger.addMoney('user-id-1', -50)).rejects.toThrow('Amount must be positive');
  });

  it('should call transaction on addMoney with valid positive amount', async () => {
    const mockTx = {
      wallet: {
        findUnique: jest.fn().mockResolvedValue({ id: 'wallet-1', userId: 'user-id-1', balance: 100 }),
        update: jest.fn().mockResolvedValue({ id: 'wallet-1', balance: 150 }),
      },
      transaction: {
        create: jest.fn().mockResolvedValue({ id: 'txn-1', reference: 'PF1234' }),
      },
      walletTransaction: {
        create: jest.fn(),
      },
      walletBalanceHistory: {
        create: jest.fn(),
      },
    };

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      return await callback(mockTx);
    });

    const result = await WalletLedger.addMoney('user-id-1', 50);

    expect(prisma.$transaction).toHaveBeenCalled();
    expect(mockTx.wallet.findUnique).toHaveBeenCalledWith({ where: { userId: 'user-id-1' } });
    expect(mockTx.wallet.update).toHaveBeenCalledWith({
      where: { id: 'wallet-1' },
      data: { balance: { increment: 50 } },
    });
    expect(result.wallet.balance).toBe(150);
  });

  it('should throw error for non-positive withdraw amount', async () => {
    await expect(WalletLedger.withdrawMoney('user-id-1', -10)).rejects.toThrow('Amount must be positive');
  });

  it('should throw insufficient balance error if withdraw amount exceeds balance', async () => {
    const mockTx = {
      wallet: {
        findUnique: jest.fn().mockResolvedValue({ id: 'wallet-1', balance: 30 }),
      },
    };

    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      return await callback(mockTx);
    });

    await expect(WalletLedger.withdrawMoney('user-id-1', 50)).rejects.toThrow('Insufficient wallet balance');
  });
});
