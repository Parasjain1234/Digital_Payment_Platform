'use client';

import React, { useState } from 'react';
import Layout from '../../components/Layout';
import { useRewards, useReferrals } from '../../hooks/usePayFlowData';
import { Gift, Copy, Check, Users, Sparkles, Trophy, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function RewardsCenter() {
  const { data: rewardsData } = useRewards();
  const { data: referralsData } = useReferrals();
  const [copied, setCopied] = useState(false);

  // Scratch card simulation states
  const [scratchedCards, setScratchedCards] = useState<Record<number, boolean>>({});
  const [scratchValue, setScratchValue] = useState<Record<number, number>>({
    0: 15,
    1: 50,
    2: 10,
    3: 100,
  });

  const handleCopyCode = () => {
    if (!referralsData?.referralCode) return;
    navigator.clipboard.writeText(referralsData.referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleScratch = (idx: number) => {
    if (scratchedCards[idx]) return;
    setScratchedCards((prev) => ({ ...prev, [idx]: true }));
  };

  const dummyCards = [
    { title: 'Welcome Reward', desc: 'Tap to scratch' },
    { title: 'Utility Bonanza', desc: 'Tap to scratch' },
    { title: 'P2P Champion', desc: 'Tap to scratch' },
    { title: 'Weekly Special', desc: 'Tap to scratch' },
  ];

  return (
    <Layout title="Rewards & Referrals">
      <div className="space-y-6 pb-24 md:pb-8">
        
        {/* Page Heading */}
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">Rewards Hub</h2>
          <p className="text-slate-400 text-xs mt-0.5">Collect assured cashbacks and share invite codes</p>
        </div>

        {/* Totals Earnings Card */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-5 rounded-3xl glass-panel border border-border-light dark:border-border-dark flex items-center gap-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-warning flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Cashback Payouts</span>
              <p className="text-xl font-black text-slate-800 dark:text-white">
                ₹{(rewardsData?.stats?.totalCashback || 0).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="p-5 rounded-3xl glass-panel border border-border-light dark:border-border-dark flex items-center gap-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-primary flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Scratch Vouchers</span>
              <p className="text-xl font-black text-slate-800 dark:text-white">
                {rewardsData?.stats?.totalRewards || 0} claimed
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Scratch Cards Section */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Scratch Cards</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {dummyCards.map((card, i) => {
              const isScratched = scratchedCards[i];
              const value = scratchValue[i];

              return (
                <div
                  key={i}
                  onClick={() => handleScratch(i)}
                  className="aspect-square rounded-3xl relative overflow-hidden shadow-md cursor-pointer border border-border-light dark:border-border-dark"
                >
                  <AnimatePresence>
                    {!isScratched ? (
                      <motion.div
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="absolute inset-0 bg-purple-gradient p-4 flex flex-col justify-between items-center text-center z-10"
                      >
                        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white">
                          <Gift className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-[10px] text-white uppercase tracking-wider">{card.title}</p>
                          <p className="text-[9px] text-purple-100 mt-0.5">{card.desc}</p>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, scale: 1.1 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute inset-0 bg-slate-50 dark:bg-slate-900 p-4 flex flex-col justify-between items-center text-center"
                      >
                        <div className="w-8 h-8 rounded-full bg-success/10 text-success flex items-center justify-center">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-[9px] text-slate-400 font-bold uppercase">Cashback Reward</span>
                          <p className="text-2xl font-black text-slate-800 dark:text-white mt-1">₹{value}</p>
                          <p className="text-[8px] text-success font-bold uppercase tracking-widest mt-1">Credited</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>

        {/* Invite & Referrals Segment */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-5 space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">Invite & Earn ₹50</h3>
              <p className="text-slate-400 text-[10px] mt-0.5">Get ₹50 when your friends register and make their first transaction of ₹100+</p>
            </div>
            <Users className="w-5 h-5 text-primary" />
          </div>

          {/* Code display bar */}
          <div className="flex items-center gap-2 p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-border-light dark:border-border-dark">
            <div className="flex-1">
              <span className="text-[8px] font-bold text-slate-400 uppercase">Your Refer Code</span>
              <p className="font-mono font-bold text-sm text-slate-800 dark:text-white mt-0.5">
                {referralsData?.referralCode || 'PARAS123'}
              </p>
            </div>
            <button
              onClick={handleCopyCode}
              className="px-3.5 py-2 bg-primary/10 border border-primary/20 text-primary dark:text-primary-light font-bold text-xs rounded-xl hover:bg-primary/20 transition flex items-center gap-1"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-success" /> Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy Code
                </>
              )}
            </button>
          </div>

          {/* Referral Statistics */}
          {referralsData?.summary && (
            <div className="grid grid-cols-3 gap-2 pt-2 text-center">
              <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-border-light dark:border-border-dark">
                <span className="text-[8px] font-bold text-slate-400 uppercase">Invited</span>
                <p className="font-black text-sm text-slate-800 dark:text-white mt-0.5">{referralsData.summary.invitedCount}</p>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-border-light dark:border-border-dark">
                <span className="text-[8px] font-bold text-slate-400 uppercase">Active</span>
                <p className="font-black text-sm text-slate-800 dark:text-white mt-0.5">{referralsData.summary.activeCount}</p>
              </div>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-border-light dark:border-border-dark">
                <span className="text-[8px] font-bold text-slate-400 uppercase">Earned</span>
                <p className="font-black text-sm text-success mt-0.5">₹{referralsData.summary.earnings}</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
}
