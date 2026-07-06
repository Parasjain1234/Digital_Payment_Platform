'use client';

import React, { useState } from 'react';
import Layout from '../../components/Layout';
import { Camera, Scan, Upload, Sparkles, Check } from 'lucide-react';
import { motion } from 'framer-motion';

export default function QRScanner() {
  const [scanStep, setScanStep] = useState<'scan' | 'processing'>('scan');

  const handleSelectMock = (upiId: string) => {
    setScanStep('processing');
    setTimeout(() => {
      window.location.assign(`/send?query=${upiId}`);
    }, 1200);
  };

  const mockQrs = [
    { name: 'Aditya Grocery Store', upi: 'aditya@payflow', desc: 'Scan and pay local merchant' },
    { name: 'Rohan (Friend)', upi: '9876543210', desc: 'Scan peer transfer QR' },
    { name: 'Electricity Office', upi: 'elec@payflow', desc: 'Scan bill receipt' },
  ];

  return (
    <Layout title="Scan QR Code">
      <div className="max-w-md mx-auto py-6 space-y-6">
        
        <div>
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">Scan and Pay</h2>
          <p className="text-slate-400 text-xs mt-0.5">Point camera at any PayFlow QR or upload code image</p>
        </div>

        {scanStep === 'scan' ? (
          <div className="space-y-6">
            {/* Viewfinder Mock */}
            <div className="relative w-full aspect-square rounded-3xl bg-slate-900 overflow-hidden flex items-center justify-center border-4 border-slate-800 shadow-2xl">
              {/* Scan Overlay Glow */}
              <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-primary/20 to-primary/5 animate-pulse" />
              
              {/* Scan Reticle corners */}
              <div className="absolute top-10 left-10 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-lg" />
              <div className="absolute top-10 right-10 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-lg" />
              <div className="absolute bottom-10 left-10 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-lg" />
              <div className="absolute bottom-10 right-10 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-lg" />

              {/* Red laser line animation */}
              <motion.div
                animate={{ y: [-60, 60] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                className="absolute left-12 right-12 h-1 bg-primary shadow-[0_0_10px_rgba(139,92,246,0.8)] rounded"
              />

              <div className="z-10 text-center space-y-2">
                <Camera className="w-10 h-10 text-slate-400 mx-auto animate-pulse" />
                <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase">Initializing Camera...</span>
              </div>
            </div>

            {/* Sandbox Quick Select Mock */}
            <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-primary" />
                <span>Select Sandbox QR Mock Code</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal">
                Since active camera access requires SSL and direct local hardware permissions, click any prototype contact below to simulate scanning their QR:
              </p>
              
              <div className="space-y-2.5 pt-2">
                {mockQrs.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectMock(item.upi)}
                    className="w-full p-3 rounded-2xl border border-border-light dark:border-border-dark text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-700 dark:text-slate-200">{item.name}</p>
                      <p className="text-[9px] text-slate-400">{item.desc}</p>
                    </div>
                    <Scan className="w-4 h-4 text-primary opacity-80" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-20 text-center space-y-4">
            <Check className="w-16 h-16 text-success mx-auto animate-bounce" />
            <h3 className="text-lg font-extrabold text-slate-800 dark:text-white">QR Code Processed</h3>
            <p className="text-slate-400 text-xs animate-pulse">Redirecting to payment screen...</p>
          </div>
        )}

      </div>
    </Layout>
  );
}
