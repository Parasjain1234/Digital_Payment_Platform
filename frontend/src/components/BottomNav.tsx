'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, History, QrCode, Gift, User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function BottomNav() {
  const pathname = usePathname();

  const navItems = [
    { label: 'Home', path: '/dashboard', icon: Home },
    { label: 'History', path: '/history', icon: History },
    { label: 'Scan', path: '/scan', icon: QrCode, highlight: true },
    { label: 'Rewards', path: '/rewards', icon: Gift },
    { label: 'Profile', path: '/profile', icon: User },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass-panel border-t border-border-light dark:border-border-dark px-4 py-2 safe-bottom flex justify-around items-center">
      {navItems.map((item) => {
        const isActive = pathname === item.path;
        const Icon = item.icon;

        if (item.highlight) {
          return (
            <Link key={item.path} href={item.path} className="relative -mt-6">
              <motion.div
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
                className="w-14 h-14 rounded-full btn-primary flex items-center justify-center shadow-lg shadow-primary/30 border-4 border-background-light dark:border-background-dark"
              >
                <Icon className="w-6 h-6 text-white" />
              </motion.div>
            </Link>
          );
        }

        return (
          <Link key={item.path} href={item.path} className="relative flex flex-col items-center py-1 px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
            <motion.div
              whileTap={{ scale: 0.9 }}
              className="flex flex-col items-center"
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-primary dark:text-primary-light' : 'text-slate-400 dark:text-slate-500'}`} />
              <span className={isActive ? 'text-primary dark:text-primary-light font-semibold' : ''}>
                {item.label}
              </span>
            </motion.div>
            {isActive && (
              <motion.div
                layoutId="bottomTabIndicator"
                className="absolute bottom-0 w-8 h-1 bg-primary dark:bg-primary-light rounded-full"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
          </Link>
        );
      })}
    </div>
  );
}
