'use client';

import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { useAuthStore } from '../../store/authStore';
import { useBankAccounts } from '../../hooks/usePayFlowData';
import { apiFetch } from '../../lib/api';
import {
  User as UserIcon,
  ShieldCheck,
  ShieldAlert,
  Building,
  Key,
  CheckCircle,
  Plus,
  Info,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function ProfilePage() {
  const { user, updateUserKycStatus } = useAuthStore();
  const { data: bankAccounts, refetch: refetchBanks } = useBankAccounts();

  // Change Password Form State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');

  // Link Bank Account State
  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountNum, setAccountNum] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [bankSuccess, setBankSuccess] = useState('');
  const [bankError, setBankError] = useState('');

  // KYC submission form state
  const [govIdType, setGovIdType] = useState<'PAN' | 'AADHAAR'>('PAN');
  const [govIdNum, setGovIdNum] = useState('');
  const [kycSuccess, setKycSuccess] = useState('');
  const [kycError, setKycError] = useState('');

  // Fetch current KYC details if pending
  const [kycDetails, setKycDetails] = useState<any>(null);

  useEffect(() => {
    if (user?.kycStatus !== 'NOT_SUBMITTED') {
      apiFetch('/kyc/status')
        .then((res) => setKycDetails(res.kyc))
        .catch((err) => console.log('No KYC details fetched:', err.message));
    }
  }, [user]);

  const handleLinkBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankError('');
    setBankSuccess('');

    try {
      await apiFetch('/wallet/link-bank', {
        method: 'POST',
        body: JSON.stringify({ bankName, accountNumber: accountNum, ifscCode: ifsc }),
      });
      setBankSuccess('Bank account linked successfully!');
      setAccountNum('');
      setIfsc('');
      refetchBanks();
    } catch (err: any) {
      setBankError(err.message || 'Failed to link account.');
    }
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setKycError('');
    setKycSuccess('');

    try {
      // Simulate ID and selfie uploads by using high quality stock image placeholders
      const dummyIdUrl = 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?w=400';
      const dummySelfieUrl = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400';

      const res = await apiFetch('/kyc/submit', {
        method: 'POST',
        body: JSON.stringify({
          govIdType,
          govIdNumber: govIdNum,
          idImageUrl: dummyIdUrl,
          selfieImageUrl: dummySelfieUrl,
        }),
      });

      setKycSuccess(res.message || 'KYC documents uploaded successfully!');
      updateUserKycStatus('PENDING');
      setKycDetails(res.kyc);
    } catch (err: any) {
      setKycError(err.message || 'KYC upload failed.');
    }
  };

  return (
    <Layout title="My Profile">
      <div className="space-y-6 pb-24 md:pb-8">
        
        {/* User Card info */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-6 flex items-center gap-4 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-purple-gradient text-white flex items-center justify-center font-bold text-lg shadow">
            {user ? user.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase() : 'PF'}
          </div>
          <div className="flex-1">
            <h3 className="font-extrabold text-base text-slate-800 dark:text-white">{user?.name}</h3>
            <p className="text-slate-400 text-xs mt-0.5">{user?.email} • {user?.mobile}</p>
          </div>
          {user?.kycStatus === 'APPROVED' ? (
            <span className="px-2.5 py-1 bg-success/15 text-success rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              <UserCheck className="w-3.5 h-3.5" /> Verified
            </span>
          ) : (
            <span className="px-2.5 py-1 bg-warning/15 text-warning rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> KYC {user?.kycStatus.replace('_', ' ')}
            </span>
          )}
        </div>

        {/* KYC Section */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <ShieldCheck className="w-4.5 h-4.5 text-primary" />
            <span>KYC Document Verification</span>
          </div>

          {user?.kycStatus === 'NOT_SUBMITTED' && (
            <form onSubmit={handleKycSubmit} className="space-y-3">
              {kycError && <p className="text-xs text-danger">{kycError}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Document Type</label>
                  <select
                    value={govIdType}
                    onChange={(e) => setGovIdType(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary text-slate-700 dark:text-slate-200"
                  >
                    <option value="PAN">PAN Card</option>
                    <option value="AADHAAR">Aadhaar Card</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Document Number</label>
                  <input
                    type="text"
                    placeholder="Enter document details"
                    value={govIdNum}
                    onChange={(e) => setGovIdNum(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary font-bold"
                    required
                  />
                </div>
              </div>
              <div className="flex gap-2 text-[10px] text-slate-400 p-2.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-border-light dark:border-border-dark">
                <Info className="w-4 h-4 text-primary shrink-0" />
                <p>By submitting, you agree to allow PayFlow to verify your identity. Stock verification photos are auto-populated for mock sandbox compatibility.</p>
              </div>
              <button type="submit" className="w-full py-2.5 btn-primary font-bold text-xs rounded-xl shadow">
                Submit KYC Details
              </button>
            </form>
          )}

          {user?.kycStatus === 'PENDING' && (
            <div className="p-4 bg-primary/5 border border-primary/10 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-primary dark:text-primary-light">KYC Under Review</p>
              <p className="text-[10px] text-slate-400 leading-normal">
                Your verification documents ({kycDetails?.govIdType}: {kycDetails?.govIdNumber}) were uploaded successfully and are currently pending admin approval. It will be verified shortly.
              </p>
            </div>
          )}

          {user?.kycStatus === 'APPROVED' && (
            <div className="p-4 bg-success/5 border border-success/10 rounded-2xl flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-success shrink-0" />
              <div className="text-xs leading-normal">
                <p className="font-bold text-success">Identity Verified</p>
                <p className="text-[10px] text-slate-400">Full wallet benefits and P2P transfers are unlocked.</p>
              </div>
            </div>
          )}

          {user?.kycStatus === 'REJECTED' && (
            <div className="p-4 bg-danger/5 border border-danger/10 rounded-2xl space-y-2">
              <p className="text-xs font-bold text-danger">KYC Verification Rejected</p>
              <p className="text-[10px] text-slate-400">Remarks: {kycDetails?.remarks || 'Invalid card number'}</p>
              <button
                onClick={() => updateUserKycStatus('NOT_SUBMITTED')}
                className="px-4 py-2 bg-danger/10 text-danger border border-danger/20 hover:bg-danger hover:text-white rounded-xl text-xs font-bold transition mt-2"
              >
                Re-submit Documents
              </button>
            </div>
          )}
        </div>

        {/* Bank Accounts Section */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
            <Building className="w-4.5 h-4.5 text-primary" />
            <span>Linked Bank Accounts</span>
          </div>

          {/* Linked Bank list */}
          <div className="space-y-2">
            {!bankAccounts || bankAccounts.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No bank accounts linked.</p>
            ) : (
              bankAccounts.map((b: any) => (
                <div key={b.id} className="p-3 bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl flex justify-between items-center text-xs">
                  <div className="flex items-center gap-3">
                    <Building className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="font-bold text-slate-700 dark:text-slate-200">{b.bankName}</p>
                      <p className="text-[10px] text-slate-400">A/C: {b.accountNumber} • IFSC: {b.ifscCode}</p>
                    </div>
                  </div>
                  {b.isPrimary && (
                    <span className="px-2 py-0.5 bg-success/10 text-success text-[8px] font-bold rounded uppercase">Primary</span>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Link bank form */}
          <form onSubmit={handleLinkBank} className="space-y-3 border-t border-border-light dark:border-border-dark pt-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Link New Account</p>
            {bankSuccess && <p className="text-xs text-success font-semibold">{bankSuccess}</p>}
            {bankError && <p className="text-xs text-danger">{bankError}</p>}
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Bank Name (e.g. HDFC)"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                required
              />
              <input
                type="text"
                placeholder="Account Number"
                value={accountNum}
                onChange={(e) => setAccountNum(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                required
              />
              <input
                type="text"
                placeholder="IFSC Code (11 digits)"
                value={ifsc}
                onChange={(e) => setIfsc(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                maxLength={11}
                required
              />
            </div>
            <button type="submit" className="w-full py-2.5 bg-primary/10 border border-primary/20 text-primary dark:text-primary-light font-bold text-xs rounded-xl hover:bg-primary/20 transition flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" /> Link Account
            </button>
          </form>
        </div>

      </div>
    </Layout>
  );
}
