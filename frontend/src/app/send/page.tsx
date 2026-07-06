'use client';

import React, { useState } from 'react';
import Layout from '../../components/Layout';
import { apiFetch } from '../../lib/api';
import { useWallet } from '../../hooks/usePayFlowData';
import { Search, ArrowRight, CheckCircle, AlertCircle, RefreshCw, Landmark } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SendMoney() {
  const { refetch: refetchWallet } = useWallet();
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Search, 2: Amount/Confirm, 3: Success
  const [query, setQuery] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Successful transaction summary
  const [txnSummary, setTxnSummary] = useState<any>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    setErrorMsg('');
    
    // In our prototype sandbox, we let any valid-looking query proceed to Step 2
    // If it's a valid email or 10 digit number, we mock the receiver's name.
    const isEmail = query.includes('@');
    const isMobile = /^\d{10}$/.test(query);

    if (!isEmail && !isMobile) {
      setErrorMsg('Please enter a valid email or 10-digit mobile number.');
      return;
    }

    setStep(2);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await apiFetch('/wallet/transfer', {
        method: 'POST',
        body: JSON.stringify({
          receiverQuery: query,
          amount: parseFloat(amount),
          description: description || 'P2P Transfer',
        }),
      });

      // Save summary
      setTxnSummary({
        id: res.transaction.id,
        ref: res.transaction.reference,
        amount: parseFloat(amount),
        receiver: query,
        date: new Date(res.transaction.createdAt).toLocaleString(),
        cashback: res.cashbackEarned || 0.0,
      });

      refetchWallet();
      setStep(3);
    } catch (err: any) {
      setErrorMsg(err.message || 'Transfer failed. Check sender balance/kyc.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="Send Money">
      <div className="max-w-md mx-auto py-6">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">Who are you sending to?</h2>
                <p className="text-slate-400 text-xs mt-0.5">Search via registered mobile number or email ID</p>
              </div>

              {errorMsg && (
                <div className="p-3 bg-danger/10 border border-danger/20 text-danger text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSearch} className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Enter Email or 10-digit Phone Number"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:border-primary transition font-semibold"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 btn-primary shadow-lg text-sm"
                >
                  Verify Recipient <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Sandbox Mock Shortcuts */}
              <div className="space-y-2 pt-4 border-t border-border-light dark:border-border-dark">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Demo Quick Selection</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { setQuery('paras@payflow.com'); setStep(2); }}
                    className="p-2.5 rounded-xl border border-border-light dark:border-border-dark text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    <p className="font-bold text-slate-700 dark:text-slate-200">Paras Jain</p>
                    <p className="text-[9px] text-slate-400">paras@payflow.com</p>
                  </button>
                  <button
                    onClick={() => { setQuery('9876543210'); setStep(2); }}
                    className="p-2.5 rounded-xl border border-border-light dark:border-border-dark text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                  >
                    <p className="font-bold text-slate-700 dark:text-slate-200">Demo User</p>
                    <p className="text-[9px] text-slate-400">9876543210</p>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center pb-2 border-b border-border-light dark:border-border-dark">
                <div>
                  <span className="text-[10px] font-bold text-primary dark:text-primary-light uppercase tracking-widest">Recipient Verified</span>
                  <h3 className="font-black text-slate-800 dark:text-white truncate max-w-xs">{query}</h3>
                </div>
                <button
                  onClick={() => { setStep(1); setAmount(''); setErrorMsg(''); }}
                  className="text-xs text-slate-400 hover:text-slate-650 hover:underline"
                >
                  Change
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 bg-danger/10 border border-danger/20 text-danger text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSend} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Amount (INR)</label>
                  <input
                    type="number"
                    placeholder="₹ Enter Transfer Amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl py-3.5 px-4 text-xl font-extrabold focus:outline-none focus:border-primary transition"
                    required
                    min={1}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Add Description note</label>
                  <input
                    type="text"
                    placeholder="e.g. Rent, Dinner, Coffee"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-slate-100 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl py-3.5 px-4 text-xs focus:outline-none focus:border-primary transition font-semibold"
                  />
                </div>

                <div className="p-4 bg-slate-100 dark:bg-slate-900/60 rounded-2xl border border-border-light dark:border-border-dark flex items-center gap-3">
                  <Landmark className="w-5 h-5 text-slate-400" />
                  <div className="text-xs leading-normal">
                    <p className="font-bold text-slate-700 dark:text-slate-200">Linked Wallet Balance</p>
                    <p className="text-[10px] text-slate-400">Transaction is instant, encrypted and secured.</p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 btn-primary shadow-lg text-sm"
                >
                  {loading ? 'Processing Transfer...' : `Pay ₹${amount || '0'}`}
                </button>
              </form>
            </motion.div>
          )}

          {step === 3 && txnSummary && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-6 text-center"
            >
              <div className="py-4">
                <CheckCircle className="w-16 h-16 text-success mx-auto mb-4 animate-bounce" />
                <h2 className="text-2xl font-black text-slate-800 dark:text-white">Payment Successful</h2>
                <p className="text-slate-400 text-xs">Sent to {txnSummary.receiver}</p>
              </div>

              <div className="p-6 rounded-3xl glass-panel border border-border-light dark:border-border-dark space-y-4 max-w-sm mx-auto text-left text-xs leading-relaxed">
                <div className="flex justify-between border-b border-border-light dark:border-border-dark pb-2">
                  <span className="text-slate-400">Amount Paid</span>
                  <span className="font-bold text-slate-800 dark:text-white">₹{txnSummary.amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-b border-border-light dark:border-border-dark pb-2">
                  <span className="text-slate-400">Txn Reference</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-white">{txnSummary.ref}</span>
                </div>
                <div className="flex justify-between border-b border-border-light dark:border-border-dark pb-2">
                  <span className="text-slate-400">Date & Time</span>
                  <span className="text-slate-800 dark:text-white">{txnSummary.date}</span>
                </div>
                {txnSummary.cashback > 0 && (
                  <div className="p-2.5 bg-success/10 border border-success/20 rounded-xl text-success font-semibold flex justify-between items-center">
                    <span>Cashback Awarded!</span>
                    <span>+₹{txnSummary.cashback.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-3 max-w-sm mx-auto pt-4">
                <button
                  onClick={() => { setStep(1); setAmount(''); setQuery(''); setTxnSummary(null); }}
                  className="flex-1 py-3 border border-border-light dark:border-border-dark rounded-xl font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                >
                  Send Again
                </button>
                <button
                  onClick={() => window.location.assign('/dashboard')}
                  className="flex-1 py-3 btn-primary rounded-xl font-bold text-xs shadow"
                >
                  Dashboard
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
