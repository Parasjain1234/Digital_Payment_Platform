'use client';

import React, { useState } from 'react';
import Layout from '../../components/Layout';
import { useWallet, useTransactions, useOffers, useAnalytics } from '../../hooks/usePayFlowData';
import { apiFetch } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  QrCode,
  Smartphone,
  Receipt,
  Gift,
  History,
  TrendingUp,
  X,
  CreditCard,
  CheckCircle,
  HelpCircle,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const { data: balance, refetch: refetchWallet } = useWallet();
  const { data: txData, refetch: refetchTx } = useTransactions({ limit: 4 });
  const { data: offers } = useOffers();
  const { data: analytics } = useAnalytics();

  // Dialog Modals State
  const [modalType, setModalType] = useState<'add' | 'withdraw' | 'recharge' | 'bill' | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [operator, setOperator] = useState('Airtel');
  const [phone, setPhone] = useState('');
  const [billCategory, setBillCategory] = useState('ELECTRICITY');
  const [consumerNum, setConsumerNum] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      let endpoint = '';
      let payload: any = {};

      if (modalType === 'add') {
        endpoint = '/wallet/add-money';
        payload = { amount: parseFloat(amount), description: description || 'Added money to wallet' };
      } else if (modalType === 'withdraw') {
        endpoint = '/wallet/withdraw-money';
        payload = { amount: parseFloat(amount), description: description || 'Withdrawn to bank' };
      } else if (modalType === 'recharge') {
        endpoint = '/recharge';
        payload = { operator, phoneNumber: phone, planAmount: parseFloat(amount) };
      } else if (modalType === 'bill') {
        endpoint = '/bill-pay';
        payload = { category: billCategory, consumerNumber: consumerNum, amount: parseFloat(amount) };
      }

      const res = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setSuccessMsg(res.message || 'Transaction completed successfully!');
      if (res.cashbackEarned && res.cashbackEarned > 0) {
        setSuccessMsg((prev) => `${prev} Earned ₹${res.cashbackEarned} cashback!`);
      }

      // Refresh balances & tx history
      refetchWallet();
      refetchTx();

      // Reset form fields
      setAmount('');
      setDescription('');
      setPhone('');
      setConsumerNum('');
    } catch (err: any) {
      setErrorMsg(err.message || 'Transaction failed. Please check details.');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { label: 'Send Money', icon: ArrowUpRight, action: () => window.location.assign('/send'), color: 'bg-indigo-500/10 text-indigo-500' },
    { label: 'Receive / QR', icon: QrCode, action: () => window.location.assign('/receive'), color: 'bg-purple-500/10 text-purple-500' },
    { label: 'Scan QR', icon: QrCode, action: () => window.location.assign('/scan'), color: 'bg-pink-500/10 text-pink-500' },
    { label: 'Add Money', icon: Plus, action: () => setModalType('add'), color: 'bg-emerald-500/10 text-emerald-500' },
    { label: 'Withdraw', icon: ArrowDownLeft, action: () => setModalType('withdraw'), color: 'bg-blue-500/10 text-blue-500' },
    { label: 'Mobile Recharge', icon: Smartphone, action: () => setModalType('recharge'), color: 'bg-amber-500/10 text-amber-500' },
    { label: 'Pay Bills', icon: Receipt, action: () => setModalType('bill'), color: 'bg-rose-500/10 text-rose-500' },
    { label: 'Rewards Center', icon: Gift, action: () => window.location.assign('/rewards'), color: 'bg-violet-500/10 text-violet-500' },
  ];

  return (
    <Layout title="Dashboard">
      <div className="space-y-6 pb-24 md:pb-8">
        
        {/* Top Welcome Panel */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-xl md:text-2xl font-black">Namaste, {user?.name}!</h1>
            <p className="text-slate-400 text-xs mt-0.5">Welcome to your secure UPI dashboard</p>
          </div>
          {user?.kycStatus !== 'APPROVED' && (
            <motion.div
              whileHover={{ scale: 1.02 }}
              onClick={() => window.location.assign('/profile')}
              className="px-3 py-1.5 bg-warning/10 border border-warning/20 text-warning text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              Verify KYC
            </motion.div>
          )}
        </div>

        {/* Balance Card Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Main Wallet */}
          <div className="p-6 rounded-3xl bg-purple-gradient text-white shadow-xl relative overflow-hidden flex flex-col justify-between h-44">
            <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-10">
              <Wallet className="w-48 h-48" />
            </div>
            <div className="flex justify-between items-start">
              <span className="text-xs font-semibold tracking-wider text-purple-100 uppercase">Wallet Balance</span>
              <Wallet className="w-5 h-5 opacity-80" />
            </div>
            <div>
              <span className="text-3xl font-black">₹{(balance?.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="text-[10px] text-purple-200">
              Linked to: {user?.mobile}
            </div>
          </div>

          {/* Cashback Wallet */}
          <div className="p-6 rounded-3xl glass-panel border border-border-light dark:border-border-dark flex flex-col justify-between h-44">
            <div className="flex justify-between items-start">
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Cashback Earned</span>
              <Gift className="w-5 h-5 text-success" />
            </div>
            <div>
              <span className="text-3xl font-black text-slate-800 dark:text-white">
                ₹{(balance?.cashbackBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-[10px] text-success font-bold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Assured 2% on transfers
            </div>
          </div>

          {/* Savings Vault */}
          <div className="p-6 rounded-3xl glass-panel border border-border-light dark:border-border-dark flex flex-col justify-between h-44">
            <div className="flex justify-between items-start">
              <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Vault Savings</span>
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div>
              <span className="text-3xl font-black text-slate-800 dark:text-white">
                ₹{(balance?.monthlySavings || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-[10px] text-slate-400">
              1% auto-savings active
            </div>
          </div>
        </div>

        {/* Quick Actions Grid */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Quick Actions</h2>
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((action, i) => {
              const Icon = action.icon;
              return (
                <button
                  key={i}
                  onClick={action.action}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl glass-panel border border-border-light dark:border-border-dark hover:scale-[1.02] transition cursor-pointer text-center"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-1.5 ${action.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 leading-tight">
                    {action.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle Section: Recent Activity & Simple Spend Chart */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Recent Transactions */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Recent Activity</h2>
              <button onClick={() => window.location.assign('/history')} className="text-xs text-primary font-bold hover:underline">
                View All
              </button>
            </div>
            <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-4 divide-y divide-border-light dark:divide-border-dark space-y-3">
              {!txData?.transactions || txData.transactions.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No transaction activity found.
                </div>
              ) : (
                txData.transactions.map((tx: any, idx: number) => {
                  const isCredit = tx.receiverId === user?.id || tx.type === 'CREDIT' || tx.type === 'CASHBACK';
                  return (
                    <div key={tx.id} className={`flex justify-between items-center pt-3 ${idx === 0 ? 'pt-0' : ''}`}>
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black ${
                          isCredit ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                        }`}>
                          {isCredit ? '+' : '-'}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate max-w-[150px] sm:max-w-[200px]">
                            {tx.description}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(tx.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>
                      <span className={`text-xs font-bold ${isCredit ? 'text-success' : 'text-slate-800 dark:text-white'}`}>
                        {isCredit ? '+' : '-'}₹{tx.amount.toFixed(2)}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Simple Spending Trend Chart */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Spending Trends</h2>
            <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-4 h-48 flex items-center justify-center">
              {analytics?.monthlyTrends ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.monthlyTrends}>
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} width={25} />
                    <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', fontSize: '10px' }} />
                    <Line type="monotone" dataKey="spends" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-xs text-slate-400">Loading charts...</div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic offers slider */}
        {offers && offers.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Exclusive Offers</h2>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {offers.map((offer: any) => (
                <div
                  key={offer.id}
                  className="min-w-[280px] w-72 h-36 rounded-3xl glass-panel border border-border-light dark:border-border-dark p-4 flex flex-col justify-between shrink-0 relative overflow-hidden bg-cover bg-center"
                  style={{ backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.8)), url(${offer.bannerUrl})` }}
                >
                  <div>
                    <span className="px-2 py-0.5 rounded bg-primary text-white text-[9px] font-bold uppercase tracking-wider">
                      CODE: {offer.code}
                    </span>
                    <h3 className="font-extrabold text-sm text-white mt-2 leading-snug">{offer.title}</h3>
                  </div>
                  <p className="text-[10px] text-slate-300 line-clamp-2">{offer.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Form Modal Dialog Overlay */}
        <AnimatePresence>
          {modalType && (
            <>
              <div className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm" onClick={() => setModalType(null)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 30 }}
                className="fixed inset-x-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:max-w-md sm:mx-auto bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-3xl shadow-2xl p-6 z-50 space-y-5"
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-base text-slate-800 dark:text-white capitalize">
                    {modalType === 'add' && 'Add Money to Wallet'}
                    {modalType === 'withdraw' && 'Withdraw to Bank'}
                    {modalType === 'recharge' && 'Mobile Recharge'}
                    {modalType === 'bill' && 'Pay Utility Bill'}
                  </h3>
                  <button onClick={() => { setModalType(null); setSuccessMsg(''); setErrorMsg(''); }} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-850">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                {successMsg ? (
                  <div className="py-6 text-center space-y-3">
                    <CheckCircle className="w-12 h-12 text-success mx-auto animate-bounce" />
                    <p className="text-sm font-bold text-slate-800 dark:text-white">{successMsg}</p>
                    <button
                      onClick={() => { setModalType(null); setSuccessMsg(''); }}
                      className="px-6 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold text-xs rounded-xl hover:bg-slate-200"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleAction} className="space-y-4">
                    {errorMsg && (
                      <div className="p-3 bg-danger/10 border border-danger/20 text-danger text-xs rounded-xl">
                        {errorMsg}
                      </div>
                    )}

                    {modalType === 'recharge' && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-400">Operator</label>
                          <select
                            value={operator}
                            onChange={(e) => setOperator(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                          >
                            <option value="Jio">Jio Mobile</option>
                            <option value="Airtel">Bharti Airtel</option>
                            <option value="Vi">Vodafone Idea</option>
                            <option value="BSNL">BSNL</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-400">Phone Number</label>
                          <input
                            type="text"
                            placeholder="10 digit number"
                            maxLength={10}
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                            required
                          />
                        </div>
                      </div>
                    )}

                    {modalType === 'bill' && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-400">Category</label>
                          <select
                            value={billCategory}
                            onChange={(e) => setBillCategory(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                          >
                            <option value="ELECTRICITY">Electricity Bill</option>
                            <option value="WATER">Water Bill</option>
                            <option value="GAS">Gas Cylinder</option>
                            <option value="BROADBAND">Broadband Internet</option>
                            <option value="DTH">DTH Cable</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-400">Consumer Number</label>
                          <input
                            type="text"
                            placeholder="e.g. 1042506"
                            value={consumerNum}
                            onChange={(e) => setConsumerNum(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                            required
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-slate-400">Amount (INR)</label>
                      <input
                        type="number"
                        placeholder="₹ Amount to pay"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2.5 px-3.5 text-sm font-extrabold focus:outline-none focus:border-primary"
                        required
                      />
                    </div>

                    {(modalType === 'add' || modalType === 'withdraw') && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400">Remark (Optional)</label>
                        <input
                          type="text"
                          placeholder="Note description"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary"
                        />
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 rounded-2xl font-bold flex items-center justify-center gap-2 btn-primary shadow-lg text-xs"
                    >
                      {loading ? 'Processing...' : 'Confirm Payment'}
                    </button>
                  </form>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
}
