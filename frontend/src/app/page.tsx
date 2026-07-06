'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Smartphone, ShieldCheck, Zap, Sparkles, Star, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const features = [
    {
      icon: Zap,
      title: 'Instant Transfers',
      description: 'Transfer money instantly to any bank account or UPI ID in seconds. Zero fees, zero delays.',
    },
    {
      icon: ShieldCheck,
      title: 'Military-Grade Security',
      description: 'Encrypted multi-factor authentication, biometric locks, and real-time fraud monitoring.',
    },
    {
      icon: Sparkles,
      title: 'Cashback & Rewards',
      description: 'Earn assured scratch cards and cashback on every recharge, bill payment, or peer transfer.',
    },
    {
      icon: Smartphone,
      title: 'Unified Wallet',
      description: 'Add, store, and withdraw money directly from your digital wallet. One tap is all it takes.',
    },
  ];

  const faqs = [
    {
      q: 'What is PayFlow UPI?',
      a: 'PayFlow UPI is a premium, secure, and instant peer-to-peer payment app styled for modern Indian users to send money, recharge mobiles, pay bills, and earn assured rewards.',
    },
    {
      q: 'Are there any fees for wallet transfers?',
      a: 'Absolutely not! Wallet deposits, P2P transfers, and withdrawals are entirely free of cost on PayFlow.',
    },
    {
      q: 'How does the cashback engine work?',
      a: 'Our automated cashback engine monitors your transaction types (recharges, bills, or sends) and dynamically applies campaign criteria. Once matched, cashback is instantly credited to your wallet.',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-background-dark text-slate-900 dark:text-slate-100 flex flex-col selection:bg-primary/20">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 h-16 z-50 glass-panel border-b border-border-light dark:border-border-dark px-4 md:px-8 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-purple-gradient flex items-center justify-center font-bold text-white shadow-md">
            PF
          </div>
          <span className="font-extrabold text-lg bg-purple-gradient text-gradient">PayFlow</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-sm font-medium hover:text-primary transition">
            Login
          </Link>
          <Link href="/signup" className="px-4 py-2 rounded-xl text-xs font-semibold btn-primary">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 max-w-5xl mx-auto text-center flex-1 flex flex-col justify-center items-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl flex flex-col items-center"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary dark:text-primary-light mb-6">
            <Sparkles className="w-3.5 h-3.5 animate-spin" /> Rewarding Payments for Everyone
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.15] mb-6">
            The Next Generation of <br />
            <span className="bg-purple-gradient text-gradient">UPI Payments</span> is Here
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-base sm:text-lg max-w-xl mb-8 leading-relaxed">
            Experience Indian payments redesigned. Instantly send money, scan QR codes, pay bills, and claim assured cashback and scratch cards.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center w-full max-w-xs sm:max-w-md">
            <Link href="/signup" className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 btn-primary shadow-lg">
              Open Free Account <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/login" className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-semibold border border-slate-300 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center">
              Login
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 bg-slate-100 dark:bg-slate-900/40 border-y border-border-light dark:border-border-dark">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">Designed for Speed and Rewards</h2>
            <p className="text-slate-400 text-sm">Everything you expect from a premium UPI wallet app.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="p-6 rounded-2xl glass-panel border border-border-light dark:border-border-dark flex gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.description}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">Loved by Users</h2>
          <p className="text-slate-400 text-sm">See what our community has to say about the PayFlow experience.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { name: 'Aditya Sen', text: 'Earned over ₹450 cashback in just my first week of utility bill payments!' },
            { name: 'Rohan Mehta', text: 'The QR scan engine is incredibly fast. Clean UI layout with zero cluttered ads.' },
            { name: 'Divya Iyer', text: 'Beautiful animations, smooth transactions, and instant bank cashbacks.' },
          ].map((t, idx) => (
            <div key={idx} className="p-6 rounded-2xl glass-panel border border-border-light dark:border-border-dark flex flex-col justify-between">
              <div className="flex gap-1 mb-4 text-warning">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-slate-600 dark:text-slate-300 text-sm italic mb-6">"{t.text}"</p>
              <span className="font-bold text-xs text-slate-800 dark:text-white">- {t.name}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-4 bg-slate-100 dark:bg-slate-900/40 border-t border-border-light dark:border-border-dark">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-center mb-12">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="rounded-2xl glass-panel border border-border-light dark:border-border-dark overflow-hidden"
              >
                <button
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  className="w-full px-6 py-4 flex justify-between items-center text-left font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50 transition"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${activeFaq === i ? 'rotate-185' : ''}`} />
                </button>
                {activeFaq === i && (
                  <div className="px-6 pb-5 pt-1 text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-t border-border-light dark:border-border-dark">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center border-t border-border-light dark:border-border-dark text-xs text-slate-400 bg-background-light dark:bg-background-dark">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <span className="font-bold text-sm bg-purple-gradient text-gradient">PayFlow UPI</span>
          <span>&copy; 2026 PayFlow. Created as a premium prototype application.</span>
        </div>
      </footer>
    </div>
  );
}
