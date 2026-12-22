'use client';

import React, { useState, useEffect } from 'react';

interface VaultBalance {
  total: number;
  committed: number;
  free: number;
  currency: string;
}

export default function AccountVaultPage() {
  const [balance, setBalance] = useState<VaultBalance | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [withdrawing, setWithdrawing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchVaultBalance();
  }, []);

  const fetchVaultBalance = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/account/vault');
      if (!res.ok) {
        throw new Error('Failed to fetch vault balance');
      }
      const data = await res.json();
      setBalance(data);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    if (!balance || balance.free <= 0) return;

    try {
      setWithdrawing(true);
      setError(null);
      setSuccessMessage(null);

      const res = await fetch('/api/account/vault/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to withdraw remaining balance');
      }

      const data = await res.json();
      setSuccessMessage(`Successfully withdrew ${data.withdrawn || balance.free} ${balance.currency}`);
      await fetchVaultBalance();
    } catch (err: any) {
      setError(err.message || 'Withdrawal failed');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto p-6 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg shadow-md mt-10">
      <h1 className="text-2xl font-bold mb-4">Vault Balance & Withdrawal</h1>

      {loading && (
        <div className="flex justify-center items-center py-10" aria-label="Loading vault balance">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      )}

      {error && (
        <div className="p-4 mb-4 bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-200 rounded" role="alert">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="p-4 mb-4 bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-200 rounded" role="status">
          {successMessage}
        </div>
      )}

      {!loading && !balance && !error && (
        <div className="text-center py-10 text-gray-500 dark:text-gray-400">
          No vault balance information available.
        </div>
      )}

      {!loading && balance && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">Total Balance</p>
              <p className="text-xl font-semibold">{balance.total} {balance.currency}</p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">Committed Funds</p>
              <p className="text-xl font-semibold">{balance.committed} {balance.currency}</p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">Free Funds (Withdrawable)</p>
              <p className="text-xl font-semibold text-green-600 dark:text-green-400">{balance.free} {balance.currency}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleWithdraw}
              disabled={withdrawing || balance.free <= 0}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {withdrawing ? 'Processing...' : 'Withdraw Free Balance'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
