'use client';

import React, { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useRouter } from 'next/navigation';
import Header from './Header';
import BottomNav from './BottomNav';
import Link from 'next/link';
import { Home, History, QrCode, Gift, User, LogOut, ShieldAlert } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';

export default function Layout({ children, title = 'PayFlow' }: { children: React.ReactNode; title?: string }) {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background-dark flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-gradient animate-bounce flex items-center justify-center font-black text-white text-lg shadow-lg shadow-primary/30">
            PF
          </div>
          <span className="text-slate-400 text-sm font-semibold tracking-wider animate-pulse">Loading PayFlow...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const sidebarItems = [
    { label: 'Home Dashboard', path: '/dashboard', icon: Home },
    { label: 'Scan Pay QR', path: '/scan', icon: QrCode },
    { label: 'Txn History', path: '/history', icon: History },
    { label: 'Rewards & Referrals', path: '/rewards', icon: Gift },
    { label: 'My Profile', path: '/profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark text-slate-800 dark:text-slate-200">
      <Header title={title} />

      {/* Main Container */}
      <div className="flex pt-16 min-h-screen pb-16 md:pb-0">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-border-light dark:border-border-dark fixed top-16 bottom-0 left-0 p-4 justify-between z-30">
          <div className="space-y-1.5">
            {sidebarItems.map((item) => {
              const isActive = pathname === item.path;
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition duration-200 ${
                    isActive
                      ? 'bg-purple-gradient text-white shadow-md shadow-primary/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}

            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition duration-200 ${
                  pathname === '/admin'
                    ? 'bg-red-600 text-white shadow-md'
                    : 'text-danger hover:bg-red-500/10'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                Admin Workspace
              </Link>
            )}
          </div>

          <button
            onClick={() => {
              logout();
              router.push('/login');
            }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition duration-200 mt-auto"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto min-h-[calc(100vh-4rem)]">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="max-w-4xl mx-auto"
          >
            {children}
          </motion.div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
