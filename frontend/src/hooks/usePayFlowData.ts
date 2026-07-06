import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';

// ==========================================
// 1. WALLET HOOKS
// ==========================================
export function useWallet() {
  return useQuery({
    queryKey: ['wallet'],
    queryFn: () => apiFetch('/wallet/balance').then((res) => res.wallet),
    refetchInterval: 10000, // refresh balance every 10s
  });
}

export function useBankAccounts() {
  return useQuery({
    queryKey: ['bankAccounts'],
    queryFn: () => apiFetch('/wallet/bank-accounts').then((res) => res.bankAccounts),
  });
}

// ==========================================
// 2. TRANSACTION HISTORY HOOK
// ==========================================
interface TxnFilters {
  type?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useTransactions(filters: TxnFilters = {}) {
  const queryParams = new URLSearchParams();
  if (filters.type) queryParams.append('type', filters.type);
  if (filters.status) queryParams.append('status', filters.status);
  if (filters.search) queryParams.append('search', filters.search);
  if (filters.page) queryParams.append('page', String(filters.page));
  if (filters.limit) queryParams.append('limit', String(filters.limit));

  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: () => apiFetch(`/transactions?${queryParams.toString()}`),
  });
}

// ==========================================
// 3. ANALYTICS HOOK
// ==========================================
export function useAnalytics() {
  return useQuery({
    queryKey: ['analytics'],
    queryFn: () => apiFetch('/analytics'),
  });
}

// ==========================================
// 4. OFFERS & REWARDS HOOKS
// ==========================================
export function useOffers() {
  return useQuery({
    queryKey: ['offers'],
    queryFn: () => apiFetch('/offers').then((res) => res.offers),
  });
}

export function useRewards() {
  return useQuery({
    queryKey: ['rewards'],
    queryFn: () => apiFetch('/rewards'),
  });
}

export function useReferrals() {
  return useQuery({
    queryKey: ['referrals'],
    queryFn: () => apiFetch('/referrals'),
  });
}

// ==========================================
// 5. ADMIN HOOKS
// ==========================================
export function useAdminMetrics() {
  return useQuery({
    queryKey: ['adminMetrics'],
    queryFn: () => apiFetch('/admin/metrics'),
  });
}

export function useAdminKYC() {
  return useQuery({
    queryKey: ['adminKYC'],
    queryFn: () => apiFetch('/admin/pending-kyc').then((res) => res.pendingKyc),
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ['adminUsers'],
    queryFn: () => apiFetch('/admin/users').then((res) => res.users),
  });
}

export function useAdminCampaigns() {
  return useQuery({
    queryKey: ['adminCampaigns'],
    queryFn: () => apiFetch('/admin/campaigns').then((res) => res.campaigns),
  });
}
