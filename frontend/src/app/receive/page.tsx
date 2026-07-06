'use client';

import React, { useState } from 'react';
import Layout from '../../components/Layout';
import { useAuthStore } from '../../store/authStore';
import { Copy, Share2, Check, Download, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ReceiveMoney() {
  const user = useAuthStore((state) => state.user);
  const [copied, setCopied] = useState(false);
  const [shareAmount, setShareAmount] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Generate UPI-like details
  const upiId = user ? `${user.mobile}@payflow` : 'user@payflow';
  
  // Construct dynamic QR Server API URL
  const qrUrl = user
    ? `https://api.qrserver.com/v1/create-qr-code/?size=250x250&color=8b5cf6&data=${encodeURIComponent(
        `upi://pay?pa=${upiId}&pn=${user.name}&am=${shareAmount || '0'}&cu=INR`
      )}`
    : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareLink = () => {
    const link = `${window.location.origin}/send?query=${upiId}${shareAmount ? `&amount=${shareAmount}` : ''}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <Layout title="Receive Money">
      <div className="max-w-md mx-auto py-6 space-y-6">
        
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">Receive Payments</h2>
          <p className="text-slate-400 text-xs mt-0.5">Let others scan your QR or send to your UPI ID</p>
        </div>

        {/* QR Display Card */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-6 flex flex-col items-center shadow-lg relative overflow-hidden">
          <div className="w-16 h-1 bg-slate-200 dark:bg-slate-800 rounded-full mb-6" />

          <div className="p-3 bg-white rounded-3xl shadow-inner border border-slate-100 flex items-center justify-center">
            {qrUrl ? (
              <img
                src={qrUrl}
                alt="PayFlow UPI QR Code"
                className="w-48 h-48"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-xs text-slate-400">
                Generating QR...
              </div>
            )}
          </div>

          <div className="text-center mt-5 space-y-1">
            <h4 className="font-extrabold text-sm text-slate-800 dark:text-white">{user?.name}</h4>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{upiId}</p>
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold mt-4 hover:bg-slate-200 transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-success" /> Copied UPI ID
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> Copy UPI ID
              </>
            )}
          </button>
        </div>

        {/* Set Specific Amount Segment */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Request Specific Amount</h3>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="₹ Enter Amount (Optional)"
              value={shareAmount}
              onChange={(e) => setShareAmount(e.target.value)}
              className="flex-1 bg-slate-100 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-primary font-bold"
            />
            <button
              onClick={handleShareLink}
              className="px-4 py-2 bg-primary/10 border border-primary/20 text-primary dark:text-primary-light font-bold text-xs rounded-xl hover:bg-primary/20 flex items-center gap-1.5 transition"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-success" /> Link Copied
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" /> Share Request
                </>
              )}
            </button>
          </div>
        </div>

        {/* Security Warning info */}
        <div className="p-4 rounded-2xl bg-primary/5 border border-primary/10 flex gap-3 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
          <AlertCircle className="w-4 h-4 text-primary shrink-0" />
          <p>
            Always verify the sender's identity and transaction amount before completing any transfer. PayFlow UPI secure channels keep all transactions encrypted and logged.
          </p>
        </div>

      </div>
    </Layout>
  );
}
