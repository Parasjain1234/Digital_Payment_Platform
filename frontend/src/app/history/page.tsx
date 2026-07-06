'use client';

import React, { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { useTransactions } from '../../hooks/usePayFlowData';
import { useAuthStore } from '../../store/authStore';
import { apiFetch, BASE_URL } from '../../lib/api';
import {
  Search,
  Filter,
  Download,
  Info,
  ChevronLeft,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  FileSpreadsheet,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function TransactionHistory() {
  const user = useAuthStore((state) => state.user);
  
  // State variables for filtering/pagination
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [activeTxnId, setActiveTxnId] = useState<string | null>(null);
  const [activeTxn, setActiveTxn] = useState<any>(null);

  const { data, refetch, isLoading } = useTransactions({
    type,
    status,
    search,
    page,
    limit: 8,
  });

  useEffect(() => {
    refetch();
  }, [type, status, page, refetch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    refetch();
  };

  const handleViewDetails = async (id: string) => {
    setActiveTxnId(id);
    try {
      const res = await apiFetch(`/transactions/${id}`);
      setActiveTxn(res.transaction);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExportCSV = () => {
    window.open(`${BASE_URL}/transactions/export?token=${localStorage.getItem('token')}`, '_blank');
  };

  return (
    <Layout title="Transaction History">
      <div className="space-y-6 pb-24 md:pb-8">
        
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">Transaction Logs</h2>
            <p className="text-slate-400 text-xs mt-0.5 font-medium">Verify your payment ledgers and account audits</p>
          </div>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary/10 border border-primary/20 text-primary dark:text-primary-light font-bold text-xs rounded-xl hover:bg-primary/20 transition self-start sm:self-auto"
          >
            <Download className="w-4 h-4" /> Export CSV Statement
          </button>
        </div>

        {/* Filters Panel */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl p-4 flex flex-col sm:flex-row gap-3">
          {/* Search bar */}
          <form onSubmit={handleSearchSubmit} className="flex-1 relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl py-2 pl-10 pr-4 text-xs focus:outline-none focus:border-primary"
            />
          </form>

          {/* Type dropdown */}
          <select
            value={type}
            onChange={(e) => { setType(e.target.value); setPage(1); }}
            className="bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary text-slate-600 dark:text-slate-300 font-semibold"
          >
            <option value="">All Categories</option>
            <option value="CREDIT">Deposits</option>
            <option value="DEBIT">P2P Transfers</option>
            <option value="CASHBACK">Cashbacks</option>
            <option value="RECHARGE">Recharges</option>
            <option value="BILL_PAYMENT">Bills</option>
          </select>

          {/* Status dropdown */}
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl py-2 px-4 text-xs focus:outline-none focus:border-primary text-slate-600 dark:text-slate-300 font-semibold"
          >
            <option value="">All Statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        {/* Transaction History Logs List */}
        <div className="glass-panel border border-border-light dark:border-border-dark rounded-3xl overflow-hidden shadow">
          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading history logs...</div>
          ) : !data?.transactions || data.transactions.length === 0 ? (
            <div className="py-20 text-center text-xs text-slate-400">No transactions match your search.</div>
          ) : (
            <div className="divide-y divide-border-light dark:divide-border-dark">
              {data.transactions.map((tx: any) => {
                const isCredit = tx.receiverId === user?.id || tx.type === 'CREDIT' || tx.type === 'CASHBACK';
                return (
                  <div
                    key={tx.id}
                    onClick={() => handleViewDetails(tx.id)}
                    className="p-4 hover:bg-slate-50 dark:hover:bg-slate-900/30 transition cursor-pointer flex justify-between items-center"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold ${
                        isCredit ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                      }`}>
                        {isCredit ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-white max-w-[200px] sm:max-w-xs truncate">
                          {tx.description}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Ref: {tx.reference} • {new Date(tx.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className={`text-xs font-black ${isCredit ? 'text-success' : 'text-slate-800 dark:text-white'}`}>
                          {isCredit ? '+' : '-'}₹{tx.amount.toFixed(2)}
                        </p>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          tx.status === 'SUCCESS' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                        }`}>
                          {tx.status}
                        </span>
                      </div>
                      <Info className="w-4 h-4 text-slate-400 hover:text-slate-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination Toolbar */}
        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="flex justify-between items-center mt-4 px-2">
            <span className="text-[10px] text-slate-400">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="p-2 rounded-lg border border-border-light dark:border-border-dark text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage(page + 1)}
                className="p-2 rounded-lg border border-border-light dark:border-border-dark text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Transaction Detail Popup Drawer */}
        <AnimatePresence>
          {activeTxnId && activeTxn && (
            <>
              <div className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm" onClick={() => { setActiveTxnId(null); setActiveTxn(null); }} />
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 30 }}
                className="fixed inset-x-4 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:max-w-md sm:mx-auto bg-card-light dark:bg-card-dark border border-border-light dark:border-border-dark rounded-3xl shadow-2xl p-6 z-50 space-y-4"
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-sm text-slate-500 uppercase tracking-widest">Transaction Audit</h3>
                  <button onClick={() => { setActiveTxnId(null); setActiveTxn(null); }} className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <div className="text-center py-4 border-y border-border-light dark:border-border-dark space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Value</span>
                  <h2 className="text-3xl font-black text-slate-800 dark:text-white">₹{activeTxn.amount.toFixed(2)}</h2>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    activeTxn.status === 'SUCCESS' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
                  }`}>
                    {activeTxn.status}
                  </span>
                </div>

                <div className="space-y-3 text-xs leading-normal">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Reference:</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-white">{activeTxn.reference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Category:</span>
                    <span className="font-bold text-slate-800 dark:text-white">{activeTxn.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sender:</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {activeTxn.sender?.name || 'External / Deposit'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Receiver:</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {activeTxn.receiver?.name || 'PayFlow Ledger / Bank'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Date:</span>
                    <span className="text-slate-800 dark:text-white">
                      {new Date(activeTxn.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-900 border border-border-light dark:border-border-dark rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Description</span>
                    <p className="text-xs text-slate-700 dark:text-slate-200 font-medium mt-0.5">{activeTxn.description}</p>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
}
