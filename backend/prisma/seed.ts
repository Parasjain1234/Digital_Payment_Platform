import { PrismaClient, Role, KYCStatus, TransactionType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Create Campaigns
  const campaigns = [
    {
      name: 'P2P Welcome Cashback',
      description: 'Get 2% cashback on bank transfers above ₹100. Max cashback ₹50.',
      type: TransactionType.DEBIT,
      minAmount: 100.0,
      rate: 2.0,
      maxCashback: 50.0,
      isActive: true,
    },
    {
      name: 'Super Saver Mobile Recharge',
      description: 'Get 5% cashback on all mobile recharges. Max cashback ₹25.',
      type: TransactionType.RECHARGE,
      minAmount: 10.0,
      rate: 5.0,
      maxCashback: 25.0,
      isActive: true,
    },
    {
      name: 'Utility Bill Bonus',
      description: 'Get 3% cashback on electricity and gas bill payments. Max cashback ₹100.',
      type: TransactionType.BILL_PAYMENT,
      minAmount: 200.0,
      rate: 3.0,
      maxCashback: 100.0,
      isActive: true,
    },
  ];

  for (const c of campaigns) {
    await prisma.cashbackCampaign.create({
      data: c,
    });
  }
  console.log('Seeded cashback campaigns.');

  // 2. Create Seed Offers
  const offers = [
    {
      title: 'Flat ₹50 Cashback on Electricity Bills',
      description: 'Pay your monthly electricity bill via PayFlow UPI and get ₹50 assured cashback.',
      code: 'ELEC50',
      bannerUrl: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800&auto=format&fit=crop&q=60',
      expiryDate: new Date('2026-12-31'),
    },
    {
      title: 'Jio Mobile Recharge Plan discounts',
      description: 'Get up to ₹20 off on select Jio unlimited monthly plans.',
      code: 'PAYFLOWJIO',
      bannerUrl: 'https://images.unsplash.com/photo-1562408590-e32931084e23?w=800&auto=format&fit=crop&q=60',
      expiryDate: new Date('2026-12-31'),
    },
  ];

  for (const o of offers) {
    await prisma.offer.create({
      data: o,
    });
  }
  console.log('Seeded offers.');

  // 3. Create Admin and Test User
  const salt = await bcrypt.genSalt(10);
  const adminPassword = await bcrypt.hash('Admin@PayFlow123', salt);
  const userPassword = await bcrypt.hash('User@PayFlow123', salt);

  const admin = await prisma.user.create({
    data: {
      name: 'PayFlow Administrator',
      email: 'admin@payflow.com',
      mobile: '9999999999',
      passwordHash: adminPassword,
      role: Role.ADMIN,
      referralCode: 'ADMINPF1',
      kycStatus: KYCStatus.APPROVED,
      wallet: {
        create: {
          balance: 1000000.0,
          cashbackBalance: 0.0,
        },
      },
    },
  });

  const demoUser = await prisma.user.create({
    data: {
      name: 'Paras Jain',
      email: 'paras@payflow.com',
      mobile: '9876543210',
      passwordHash: userPassword,
      role: Role.USER,
      referralCode: 'PARAS123',
      kycStatus: KYCStatus.APPROVED,
      wallet: {
        create: {
          balance: 5000.0,
          cashbackBalance: 150.0,
          monthlySavings: 450.0,
        },
      },
      bankAccounts: {
        create: [
          {
            bankName: 'HDFC Bank',
            accountNumber: 'XXXXXX5012',
            ifscCode: 'HDFC0000104',
            isPrimary: true,
          },
        ],
      },
    },
  });

  console.log(`Seeded users: Admin (${admin.email}), User (${demoUser.email})`);
  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
