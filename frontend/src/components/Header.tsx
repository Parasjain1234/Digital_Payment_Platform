'use client';

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useNotificationStore } from '../store/notificationStore';
import { Bell, ShieldAlert, X, Check } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

interface HeaderProps {
  title: string;
}

export default function Header({ title }: HeaderProps) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { notifications, unreadCount, fetchNotifications, markAllRead } = useNotificationStore();
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    if (user?.id) {
      fetchNotifications();
    }
  }, [user, fetchNotifications]);

  const handleClearAll = async () => {
    await markAllRead();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 glass-panel border-b border-border-light dark:border-border-dark h-16 px-4 md:px-8 flex justify-between items-center safe-top">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="md:flex hidden items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-purple-gradient flex items-center justify-center font-bold text-white shadow-md">
            PF
          </div>
          <span className="font-extrabold text-xl bg-purple-gradient text-gradient">PayFlow</span>
        </Link>
        <span className="font-bold text-lg md:text-xl text-slate-800 dark:text-white md:ml-4">
          {title}
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Admin Dashboard Entry */}
        {user?.role === 'ADMIN' && (
          <Link
            href="/admin"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 text-danger border border-danger/20 hover:bg-danger hover:text-white text-xs font-semibold transition"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Admin Panel</span>
          </Link>
        )}

        {/* Notifications Icon & Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center border-2 border-background-light dark:border-background-dark animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifs && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifs(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 15, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 15, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl glass-panel border border-border-light dark:border-border-dark shadow-2xl p-4 z-50 overflow-hidden max-h-[480px] flex flex-col"
                >
                  <div className="flex justify-between items-center mb-3 pb-2 border-b border-border-light dark:border-border-dark">
                    <span className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-1.5">
                      Notifications {unreadCount > 0 && <span className="text-xs text-primary font-semibold">({unreadCount} new)</span>}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleClearAll}
                        className="text-xs text-primary hover:text-primary-dark font-medium flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="overflow-y-auto flex-1 space-y-2.5">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                        No new notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-xl border text-xs leading-relaxed transition ${
                            n.read
                              ? 'bg-transparent border-transparent text-slate-500 dark:text-slate-400'
                              : 'bg-card-gradient border-primary/20 text-slate-800 dark:text-slate-100 font-medium'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2 mb-1">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              n.type === 'CASHBACK'
                                ? 'bg-success/10 text-success'
                                : n.type === 'REFERRAL'
                                ? 'bg-primary/10 text-primary'
                                : n.type === 'ANNOUNCEMENT'
                                ? 'bg-warning/10 text-warning'
                                : 'bg-secondary/10 text-secondary'
                            }`}>
                              {n.type}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p>{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* Profile Avatar Icon */}
        <Link href="/profile">
          <div className="w-9 h-9 rounded-xl bg-purple-gradient text-white flex items-center justify-center font-bold text-xs shadow-md border-2 border-white dark:border-slate-800 hover:scale-105 transition cursor-pointer">
            {user ? getInitials(user.name) : 'PF'}
          </div>
        </Link>
      </div>
    </header>
  );
}
