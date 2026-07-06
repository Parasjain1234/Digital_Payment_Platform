'use client';

import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { useAdminMetrics, useAdminKYC, useAdminUsers, useAdminCampaigns } from '../../hooks/usePayFlowData';
import { apiFetch } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Users,
  CheckSquare,
  Activity,
  Award,
  ToggleLeft,
  ToggleRight,
  PlusCircle,
  X,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminWorkspace() {
  const { user } = useAuthStore();
  const router = useRouter();

  // Route protection
  useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      router.push('/dashboard');
    }
  }, [user, router]);

  const { data: metrics, refetch: refetchMetrics } = useAdminMetrics();
  const { data: pendingKyc, refetch: refetchKyc } = useAdminKYC();
  const { data: users, refetch: refetchUsers } = useAdminUsers();
  const { data: campaigns, refetch: refetchCampaigns } = useAdminCampaigns();

  // Create Campaign state
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [cName, setCName] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cType, setCType] = useState<'DEBIT' | 'RECHARGE' | 'BILL_PAYMENT'>('DEBIT');
  const [cMin, setCMin] = useState('');
  const [cRate, setCRate] = useState('');
  const [cMax, setCMax] = useState('');
  const [cLoading, setCLoading] = useState(false);

  // KYC decision remarks state
  const [remarks, setRemarks] = useState('');

  const handleKYCDecision = async (kycId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await apiFetch('/admin/kyc-decision', {
        method: 'POST',
        body: JSON.stringify({ kycId, status, remarks: remarks || undefined }),
      });
      setRemarks('');
      refetchKyc();
      refetchMetrics();
      refetchUsers();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCLoading(true);
    try {
      await apiFetch('/admin/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          name: cName,
          description: cDesc,
          type: cType,
          minAmount: parseFloat(cMin),
          rate: parseFloat(cRate),
          maxCashback: parseFloat(cMax),
        }),
      });
      setShowCreateCampaign(false);
      setCName('');
      setCDesc('');
      setCMin('');
      setCRate('');
      setCMax('');
      refetchCampaigns();
      refetchMetrics();
    } catch (err: any) {
      alert(err.message || 'Failed to create campaign');
    } finally {
      setCLoading(false);
    }
  };

  const handleToggleCampaign = async (id: string, active: boolean) => {
    try {
      await apiFetch(`/admin/campaigns/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !active }),
      });
      refetchCampaigns();
      refetchMetrics();
    } catch (err: any) {
      alert(err.message || 'Failed to update campaign state');
    }
  };

  if (!user || user.role !== 'ADMIN') return null;

  return (
    <Layout title="Admin Workspace">
      <div className="space-y-6 pb-24 md:pb-8">
        
        {/* KPI metrics cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl glass-panel border border-border-light dark:border-border-dark flex items-center gap-3">
            <Users className="w-5 h-5 text-indigo-500" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase">Total Users</span>
              <p className="text-sm font-black text-slate-800 dark:text-white">{metrics?.totalUsers || 0}</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl glass-panel border border-border-light dark:border-border-dark flex items-center gap-3">
            <CheckSquare className="w-5 h-5 text-warning" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase">Pending KYC</span>
              <p className="text-sm font-black text-slate-800 dark:text-white">{metrics?.pendingKyc || 0}</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl glass-panel border border-border-light dark:border-border-dark flex items-center gap-3">
            <Activity className="w-5 h-5 text-primary" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase">Volume (Success)</span>
              <p className="text-sm font-black text-slate-800 dark:text-white">₹{metrics?.totalVolume?.toFixed(0) || 0}</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl glass-panel border border-border-light dark:border-border-dark flex items-center gap-3">
            <Award className="w-5 h-5 text-success" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase">Cashback Paid</span>
              <p className="text-sm font-black text-slate-800 dark:text-white">₹{metrics?.totalCashbackGiven?.toFixed(0) || 0}</p>
            </div>
          </div>
        </div>

        {/* Pending KYC Approval List */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Pending KYC Submissions</h3>
          <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl overflow-hidden shadow">
            {!pendingKyc || pendingKyc.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-450 italic">No KYC submissions pending approval.</p>
            ) : (
              <div className="divide-y divide-border-light dark:divide-border-dark">
                {pendingKyc.map((kyc: any) => (
                  <div key={kyc.id} className="p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 text-xs">
                    <div>
                      <p className="font-bold text-slate-700 dark:text-slate-200">{kyc.user?.name}</p>
                      <p className="text-[10px] text-slate-400">Mobile: {kyc.user?.mobile} • Doc: {kyc.govIdType} ({kyc.govIdNumber})</p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Rejection remarks (optional)"
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className="bg-slate-100 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-1.5 px-3 text-[10px] focus:outline-none"
                      />
                      <button
                        onClick={() => handleKYCDecision(kyc.id, 'APPROVED')}
                        className="px-3 py-1.5 bg-success text-white font-bold rounded-xl text-[10px]"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleKYCDecision(kyc.id, 'REJECTED')}
                        className="px-3 py-1.5 bg-danger text-white font-bold rounded-xl text-[10px]"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cashback Campaigns List */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Cashback Campaigns</h3>
            <button
              onClick={() => setShowCreateCampaign(true)}
              className="flex items-center gap-1.5 text-xs text-primary font-bold hover:underline"
            >
              <PlusCircle className="w-4 h-4" /> Create Campaign
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!campaigns || campaigns.length === 0 ? (
              <p className="py-4 text-xs text-slate-400">No campaigns added.</p>
            ) : (
              campaigns.map((c: any) => (
                <div key={c.id} className="p-4 rounded-3xl glass-panel border border-border-light dark:border-border-dark flex justify-between items-start text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-800 dark:text-white">{c.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[8px] font-bold uppercase">{c.type}</span>
                    </div>
                    <p className="text-[10px] text-slate-400">{c.description}</p>
                    <p className="text-[10px] font-bold text-slate-500 mt-2">
                      Rate: {c.rate}% • Min Spend: ₹{c.minAmount} • Cap: ₹{c.maxCashback}
                    </p>
                  </div>
                  <button onClick={() => handleToggleCampaign(c.id, c.isActive)} className="text-slate-400">
                    {c.isActive ? (
                      <ToggleRight className="w-6 h-6 text-success" />
                    ) : (
                      <ToggleLeft className="w-6 h-6" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Campaign Creation Dialog Modal Popup */}
        <AnimatePresence>
          {showCreateCampaign && (
            <>
              <div className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm" onClick={() => setShowCreateCampaign(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="fixed inset-x-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:max-w-md sm:mx-auto bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-3xl shadow-2xl p-6 z-50 space-y-4"
              >
                <div className="flex justify-between items-center pb-2 border-b border-border-light dark:border-border-dark">
                  <h3 className="font-black text-sm text-slate-800 dark:text-white">Create Cashback Campaign</h3>
                  <button onClick={() => setShowCreateCampaign(false)} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <form onSubmit={handleCreateCampaign} className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Campaign Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Jio Recharge Special"
                      value={cName}
                      onChange={(e) => setCName(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400">Description</label>
                    <input
                      type="text"
                      placeholder="Get 5% cashback on all Jio mobile recharges"
                      value={cDesc}
                      onChange={(e) => setCDesc(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Trigger Type</label>
                      <select
                        value={cType}
                        onChange={(e) => setCType(e.target.value as any)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary text-slate-700 dark:text-slate-200"
                      >
                        <option value="DEBIT">P2P Debit Transfer</option>
                        <option value="RECHARGE">Mobile Recharge</option>
                        <option value="BILL_PAYMENT">Utility Bill Payment</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Cashback Rate (%)</label>
                      <input
                        type="number"
                        placeholder="e.g. 5.0"
                        value={cRate}
                        onChange={(e) => setCRate(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Min Spend (INR)</label>
                      <input
                        type="number"
                        placeholder="e.g. 100"
                        value={cMin}
                        onChange={(e) => setCMin(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Max Cashback (INR)</label>
                      <input
                        type="number"
                        placeholder="e.g. 50"
                        value={cMax}
                        onChange={(e) => setCMax(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={cLoading}
                    className="w-full py-3 btn-primary rounded-2xl font-bold text-xs mt-4 shadow-lg"
                  >
                    {cLoading ? 'Creating Campaign...' : 'Confirm Campaign'}
                  </button>
                </form>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
}
