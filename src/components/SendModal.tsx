import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ChainSnapshot } from '../../shared/selfa';
import { selfaApi } from '../api/client';
import { formatSlfa, truncateMiddle } from '../utils/format';

interface SendModalProps {
  open: boolean;
  snapshot: ChainSnapshot;
  initialFromWalletId?: string;
  initialToAddress?: string;
  onClose: () => void;
  onSnapshotUpdate: (snapshot: ChainSnapshot) => void;
}

export const SendModal: React.FC<SendModalProps> = ({
  open,
  snapshot,
  initialFromWalletId,
  initialToAddress,
  onClose,
  onSnapshotUpdate,
}) => {
  const [fromWalletId, setFromWalletId] = useState(
    initialFromWalletId || snapshot.wallets[0]?.id || ''
  );
  const [toAddress, setToAddress] = useState(initialToAddress || '');
  const [amount, setAmount] = useState('25');
  const [fee, setFee] = useState('0.0015');
  const [memo, setMemo] = useState('Quantum-hybrid settlement');
  const [addressCheck, setAddressCheck] = useState<{
    valid: boolean;
    hrp?: string;
    reason?: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setFromWalletId(initialFromWalletId || snapshot.wallets[0]?.id || '');
      if (initialToAddress) {
        setToAddress(initialToAddress);
      } else {
        const defaultTarget = snapshot.wallets.find(
          (w) => w.id !== (initialFromWalletId || snapshot.wallets[0]?.id)
        );
        setToAddress(defaultTarget?.address || '');
      }
      setError(null);
    }
  }, [open, initialFromWalletId, initialToAddress, snapshot.wallets]);

  useEffect(() => {
    if (!open || !toAddress.trim()) {
      setAddressCheck(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await selfaApi.validateAddress(toAddress.trim());
        setAddressCheck(res);
      } catch {
        setAddressCheck(null);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [open, toAddress]);

  if (!open) return null;

  const senderWallet = snapshot.wallets.find((w) => w.id === fromWalletId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await selfaApi.sendTransaction({
        fromWalletId,
        toAddress: toAddress.trim(),
        amount: Number(amount),
        fee: Number(fee),
        memo,
      });
      onSnapshotUpdate(res.snapshot);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transaction failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div>
            <h2 id="send-modal-title" className="text-lg font-bold text-slate-900">
              Send Hybrid SLFA Transaction
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Signed with classical Ed25519 + post-quantum WOTS+ &amp; Lattice commitment
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2.5 rounded-lg text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="send-from">
              Source Wallet
            </label>
            <select
              id="send-from"
              value={fromWalletId}
              onChange={(e) => setFromWalletId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {snapshot.wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label} ({formatSlfa(w.balance)})
                </option>
              ))}
            </select>
            {senderWallet && (
              <p className="text-[11px] font-mono text-slate-500">
                {truncateMiddle(senderWallet.address, 14, 10)}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-slate-700" htmlFor="send-to">
                Recipient SelfA or Stealth Address
              </label>
              {addressCheck && (
                <span
                  className={`text-[11px] font-medium ${
                    addressCheck.valid ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {addressCheck.valid
                    ? `Valid ${addressCheck.hrp} checksum`
                    : addressCheck.reason}
                </span>
              )}
            </div>
            <input
              id="send-to"
              type="text"
              required
              value={toAddress}
              onChange={(e) => setToAddress(e.target.value)}
              placeholder="slfa1q... or slfa1s... stealth address"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {snapshot.wallets
                .filter((w) => w.id !== fromWalletId)
                .map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setToAddress(w.address)}
                    className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    {w.label}
                  </button>
                ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700" htmlFor="send-amount">
                Amount (SLFA)
              </label>
              <input
                id="send-amount"
                type="number"
                step="0.0001"
                min="0.0001"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700" htmlFor="send-fee">
                Network Fee (SLFA)
              </label>
              <input
                id="send-fee"
                type="number"
                step="0.0001"
                min="0.0001"
                required
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="send-memo">
              Memo
            </label>
            <input
              id="send-memo"
              type="text"
              maxLength={120}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Signing Hybrid Proof...' : 'Sign & Broadcast'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
