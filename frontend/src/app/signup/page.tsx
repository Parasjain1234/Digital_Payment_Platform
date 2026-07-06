'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import { apiFetch } from '../../lib/api';
import { User, Mail, Smartphone, Lock, Gift, AlertCircle, CheckCircle, ArrowRight } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';

const signupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  mobile: z.string().length(10, 'Mobile must be 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  referralCode: z.string().optional(),
  otp: z.string().min(6, 'OTP must be 6 digits'),
});

type SignupInputs = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const loginStore = useAuthStore((state) => state.login);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [mobileNum, setMobileNum] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm<SignupInputs>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      otp: '123456', // Pre-fill mock OTP for easier developer walkthrough
    },
  });

  const triggerOtp = async () => {
    console.log("========== OTP BUTTON CLICKED ==========");
    alert("OTP button clicked");

    console.log("Mobile Number:", mobileNum);

    if (!mobileNum || mobileNum.length !== 10) {
      console.log("Invalid mobile number");

      setErrorMsg(
        'Please enter a valid 10-digit mobile number first to request OTP.'
      );
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      console.log("Sending OTP request to backend...");

      const response = await apiFetch('/auth/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mobile: mobileNum,
        }),
      });

      console.log("Backend Response:", response);

      setOtpSent(true);

      setSuccessMsg(
        'Mock OTP code sent successfully! Use 123456 to verify.'
      );

      console.log("OTP sent successfully");
    } catch (err: any) {
      console.error("OTP Error:", err);

      setErrorMsg(
        err?.message || 'Failed to send OTP code.'
      );
    }
  };

  const onSubmit = async (data: SignupInputs) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await apiFetch('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      loginStore(res.accessToken, res.user);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Sign up registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-6 rounded-3xl glass-panel border border-border-light dark:border-border-dark shadow-2xl space-y-5"
      >
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-purple-gradient flex items-center justify-center font-bold text-white shadow-md">
              PF
            </div>
            <span className="font-extrabold text-lg bg-purple-gradient text-gradient">PayFlow</span>
          </Link>
          <h2 className="text-2xl font-black">Create Account</h2>
          <p className="text-slate-400 text-xs">Join PayFlow for premium rewarding payments</p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-danger/10 border border-danger/20 text-danger text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-success/10 border border-success/20 text-success text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Paras Jain"
                  {...register('name')}
                  className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-xl py-2.5 pl-9 pr-3 text-xs focus:outline-none focus:border-primary transition"
                />
              </div>
              {errors.name && <p className="text-[9px] text-danger font-medium">{errors.name.message}</p>}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  placeholder="paras@payflow.com"
                  {...register('email')}
                  className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-xl py-2.5 pl-9 pr-3 text-xs focus:outline-none focus:border-primary transition"
                />
              </div>
              {errors.email && <p className="text-[9px] text-danger font-medium">{errors.email.message}</p>}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mobile Number</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Smartphone className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="9876543210"
                  {...register('mobile', {
                    onChange: (e) => setMobileNum(e.target.value),
                  })}
                  className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-xl py-2.5 pl-9 pr-3 text-xs focus:outline-none focus:border-primary transition"
                />
              </div>
              <button
                type="button"
                onClick={triggerOtp}
                className="px-3.5 py-2.5 bg-primary/10 border border-primary/20 hover:bg-primary/20 text-primary dark:text-primary-light font-bold text-xs rounded-xl transition"
              >
                Send OTP
              </button>
            </div>
            {errors.mobile && <p className="text-[9px] text-danger font-medium mt-0.5">{errors.mobile.message}</p>}
          </div>

          {otpSent && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">OTP Code (Mock: 123456)</label>
              <input
                type="text"
                placeholder="Enter 6-digit OTP"
                {...register('otp')}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-primary transition"
              />
              {errors.otp && <p className="text-[9px] text-danger font-medium">{errors.otp.message}</p>}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="password"
                placeholder="Min 6 characters"
                {...register('password')}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-xl py-2.5 pl-9 pr-3 text-xs focus:outline-none focus:border-primary transition"
              />
            </div>
            {errors.password && <p className="text-[9px] text-danger font-medium">{errors.password.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Referral Code (Optional)</label>
            <div className="relative">
              <Gift className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="e.g. PARAS123"
                {...register('referralCode')}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-xl py-2.5 pl-9 pr-3 text-xs focus:outline-none focus:border-primary transition"
              />
            </div>
          </div>


          <button
            type="submit"
            disabled={loading || !otpSent}
            className={`w-full py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg text-sm mt-5 ${otpSent
              ? 'btn-primary'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
              }`}
          >
            {loading ? 'Creating Account...' : 'Sign Up'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400 mt-3">
          Already have an account?{' '}
          <Link href="/login" className="text-primary dark:text-primary-light font-bold hover:underline">
            Login here
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
