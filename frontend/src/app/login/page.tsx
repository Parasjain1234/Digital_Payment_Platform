'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import { apiFetch } from '../../lib/api';
import { Mail, Lock, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';

const loginSchema = z.object({
  loginId: z.string().min(1, 'Email or Mobile number is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginInputs = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const loginStore = useAuthStore((state) => state.login);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<LoginInputs>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginInputs) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      // Set auth store details
      loginStore(res.accessToken, res.user);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid email/mobile or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md p-6 rounded-3xl glass-panel border border-border-light dark:border-border-dark shadow-2xl space-y-6"
      >
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-purple-gradient flex items-center justify-center font-bold text-white shadow-md">
              PF
            </div>
            <span className="font-extrabold text-lg bg-purple-gradient text-gradient">PayFlow</span>
          </Link>
          <h2 className="text-2xl font-black">Welcome Back</h2>
          <p className="text-slate-400 text-xs mt-1">Enter your details to access your UPI wallet</p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-danger/10 border border-danger/20 text-danger text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Email or Phone Number</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="e.g. paras@payflow.com or 9876543210"
                {...register('loginId')}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-2xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition"
              />
            </div>
            {errors.loginId && <p className="text-[10px] text-danger font-medium mt-0.5">{errors.loginId.message}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input
                type="password"
                placeholder="••••••••"
                {...register('password')}
                className="w-full bg-slate-50 dark:bg-slate-900/60 border border-border-light dark:border-border-dark rounded-2xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-primary transition"
              />
            </div>
            {errors.password && <p className="text-[10px] text-danger font-medium mt-0.5">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 btn-primary shadow-lg text-sm mt-6"
          >
            {loading ? 'Logging in...' : 'Sign In'} <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400 mt-4">
          Don't have an account?{' '}
          <Link href="/signup" className="text-primary dark:text-primary-light font-bold hover:underline">
            Register Here
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
