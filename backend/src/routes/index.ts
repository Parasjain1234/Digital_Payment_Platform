import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { WalletController } from '../controllers/walletController';
import { TransactionController } from '../controllers/transactionController';
import { KYCController } from '../controllers/kycController';
import { GeneralController } from '../controllers/generalController';
import { AdminController } from '../controllers/adminController';
import { protect, restrictTo } from '../middlewares/authMiddleware';
import { Role } from '@prisma/client';

const router = Router();

// ==========================================
// 1. AUTHENTICATION ROUTES
// ==========================================
router.post('/auth/send-otp', AuthController.sendOTP);
router.post('/auth/signup', AuthController.signup);
router.post('/auth/login', AuthController.login);
router.post('/auth/refresh', AuthController.refresh);
router.post('/auth/logout', AuthController.logout);
router.get('/auth/me', protect, AuthController.getCurrentUser);

// ==========================================
// 2. WALLET ROUTES
// ==========================================
router.get('/wallet/balance', protect, WalletController.getBalance);
router.post('/wallet/add-money', protect, WalletController.addMoney);
router.post('/wallet/withdraw-money', protect, WalletController.withdrawMoney);
router.post('/wallet/transfer', protect, WalletController.transferMoney);
router.get('/wallet/bank-accounts', protect, WalletController.getBankAccounts);
router.post('/wallet/link-bank', protect, WalletController.linkBankAccount);

// ==========================================
// 3. TRANSACTION HISTORY ROUTES
// ==========================================
router.get('/transactions', protect, TransactionController.getTransactions);
router.get('/transactions/export', protect, TransactionController.exportCSV);
router.get('/transactions/:id', protect, TransactionController.getTransactionDetails);

// ==========================================
// 4. KYC ROUTES
// ==========================================
router.post('/kyc/submit', protect, KYCController.submitKYC);
router.get('/kyc/status', protect, KYCController.getKYCDetails);

// ==========================================
// 5. BILLS & RECHARGES & GENERAL MODULES
// ==========================================
router.post('/recharge', protect, GeneralController.mobileRecharge);
router.post('/bill-pay', protect, GeneralController.payBill);
router.get('/analytics', protect, GeneralController.getSpendingAnalytics);
router.get('/offers', protect, GeneralController.getOffers);
router.get('/rewards', protect, GeneralController.getRewards);
router.get('/referrals', protect, GeneralController.getReferrals);
router.get('/notifications', protect, GeneralController.getNotifications);
router.post('/notifications/read', protect, GeneralController.markNotificationsRead);

// ==========================================
// 6. ADMIN PANEL ROUTES
// ==========================================
router.get('/admin/metrics', protect, restrictTo(Role.ADMIN), AdminController.getDashboardMetrics);
router.get('/admin/pending-kyc', protect, restrictTo(Role.ADMIN), AdminController.getPendingKYC);
router.post('/admin/kyc-decision', protect, restrictTo(Role.ADMIN), AdminController.handleKYCDecision);
router.post('/admin/campaigns', protect, restrictTo(Role.ADMIN), AdminController.createCampaign);
router.get('/admin/campaigns', protect, restrictTo(Role.ADMIN), AdminController.getCampaigns);
router.patch('/admin/campaigns/:id', protect, restrictTo(Role.ADMIN), AdminController.toggleCampaign);
router.get('/admin/users', protect, restrictTo(Role.ADMIN), AdminController.getUsers);

export default router;
