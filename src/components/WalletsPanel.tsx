import React, { useState } from 'react';
import { Check, Copy, EyeOff, KeyRound, Lock, Plus, ShieldCheck, Unlock } from 'lucide-react';
import type { AddressType, ChainSnapshot, PublicWalletSummary } from '../../shared/selfa';
import { selfaApi } from '../api/client';
import { addressTypeLabel, formatSlfa, truncateMiddle } from '../utils/format';

interface WalletsPanelProps {
  snapshot: ChainSnapshot;
  onSnapshotUpdate: (snapshot: ChainSnapshot) => void;
  onSendFromWallet: (walletId: string, presetToAddress?: string) => void;
}

export const WalletsPanel: React.FC<WalletsPanelProps> = ({
  snapshot,
  onSnapshotUpdate,
  onSendFromWallet,
}) => {
  const [selectedWalletId, setSelectedWalletId] = useState<string>(
    snapshot.wallets[0]?.id ?? ''
  );
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<AddressType>('quantum-hybrid');
  const [fundFaucet, setFundFaucet] = useState(true);
  const [stealthLabel, setStealthLabel] = useState('');
  const [validateInput, setValidateInput] = useState('');
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    hrp?: string;
    reason?: string;
  } | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedWallet: PublicWalletSummary | undefined =
    snapshot.wallets.find((w) => w.id === selectedWalletId) ?? snapshot.wallets[0];

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedValue(text);
      setTimeout(() => setCopiedValue(null), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCreateWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await selfaApi.createWallet({
        label: newLabel || `SelfA Vault ${snapshot.wallets.length + 1}`,
        addressType: newType,
        fundFromFaucet: fundFaucet,
      });
      onSnapshotUpdate(res.snapshot);
      setSelectedWalletId(res.wallet.id);
      setNewLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create wallet');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateStealth = async () => {
    if (!selectedWallet) return;
    setLoading(true);
    setError(null);
    try {
      const res = await selfaApi.createStealthAddress(
        selectedWallet.id,
        stealthLabel || `Stealth Channel #${selectedWallet.stealthSubAddresses.length + 1}`
      );
      onSnapshotUpdate(res.snapshot);
      setStealthLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to derive stealth address');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePolicy = async (
    key: 'quantumGuardLock' | 'autoRotateStealth',
    current: boolean
  ) => {
    if (!selectedWallet) return;
    setLoading(true);
    setError(null);
    try {
      const res = await selfaApi.updateWalletPolicy(selectedWallet.id, { [key]: !current });
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update policy');
    } finally {
      setLoading(false);
    }
  };

  const handleRotateEpoch = async () => {
    if (!selectedWallet) return;
    setLoading(true);
    setError(null);
    try {
      const res = await selfaApi.updateWalletPolicy(selectedWallet.id, {
        keyRotationEpoch: selectedWallet.securityPolicy.keyRotationEpoch + 1,
      });
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rotate epoch');
    } finally {
      setLoading(false);
    }
  };

  const handleValidateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateInput.trim()) return;
    const res = await selfaApi.validateAddress(validateInput.trim());
    setValidationResult(res);
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Wallet List & Create Form */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">SelfA Key Vaults</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {snapshot.wallets.length} active dual-key addresses
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {snapshot.wallets.map((w) => {
                const isSelected = w.id === selectedWallet?.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWalletId(w.id)}
                    className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {w.label}
                      </span>
                      <span className="text-sm font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                        {formatSlfa(w.balance)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono truncate">{truncateMiddle(w.address, 11, 7)}</span>
                      <span className="shrink-0">{w.stealthSubAddresses.length} stealth</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleCreateWallet}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Generate New SelfA Address</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Provisions fresh Ed25519 + WOTS+ SHA3-512 + Module-LWE keys
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700" htmlFor="wallet-label">
                Vault Label
              </label>
              <input
                id="wallet-label"
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Quantum Cold Treasury"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700" htmlFor="wallet-type">
                Address Architecture
              </label>
              <select
                id="wallet-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as AddressType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="quantum-hybrid">slfa1q · Quantum-Hybrid Standard</option>
                <option value="stealth-vault">slfa1s · Stealth Privacy Vault</option>
                <option value="threshold-multisig">slfa1m · Threshold Policy Vault</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={fundFaucet}
                onChange={(e) => setFundFaucet(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Request 100 SLFA starter transfer from Protocol Faucet</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{loading ? 'Generating Keys...' : 'Create Quantum-Hybrid Wallet'}</span>
            </button>
          </form>

          {/* Bech32m Checksum Address Validator */}
          <form
            onSubmit={handleValidateAddress}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Bech32m Address Validator</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify prefix and BCH checksum for any slfa1q / slfa1s / slfa1m address
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={validateInput}
                onChange={(e) => setValidateInput(e.target.value)}
                placeholder="Paste slfa1... address"
                className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Verify
              </button>
            </div>
            {validationResult && (
              <p
                className={`text-xs font-medium ${
                  validationResult.valid ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {validationResult.valid
                  ? `Valid ${validationResult.hrp} Bech32m checksum verified`
                  : `Invalid: ${validationResult.reason}`}
              </p>
            )}
          </form>
        </div>

        {/* Right Detail Panel: Dual Keys, Stealth Sub-Addresses & Quantum Guard */}
        {selectedWallet && (
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{addressTypeLabel(selectedWallet.addressType)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Nonce #{selectedWallet.nonce}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Epoch v{selectedWallet.securityPolicy.keyRotationEpoch}
                    </span>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">{selectedWallet.label}</h2>
                  <div className="flex items-center gap-2 pt-1">
                    <code className="text-xs font-mono text-slate-700 bg-slate-100 px-2.5 py-1.5 rounded-md break-all">
                      {selectedWallet.address}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedWallet.address)}
                      aria-label="Copy master address"
                      className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 rounded-md shrink-0 cursor-pointer"
                    >
                      {copiedValue === selectedWallet.address ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-right space-y-2 shrink-0">
                  <p className="text-xs text-slate-500">Confirmed Balance</p>
                  <p className="text-3xl font-bold font-mono tabular-nums text-slate-900">
                    {formatSlfa(selectedWallet.balance)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSendFromWallet(selectedWallet.id)}
                    className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Send From This Vault
                  </button>
                </div>
              </div>

              {/* Dual-Layer Cryptographic Fingerprint Breakdown */}
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  Dual-Layer Cryptographic Material
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <span className="font-medium text-slate-500">Classical Ed25519 Fingerprint</span>
                    <p className="font-mono text-slate-900 break-all">
                      {selectedWallet.classicalPublicKeyFingerprint}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <span className="font-medium text-slate-500">
                      Post-Quantum WOTS+ Root (SHA3-512)
                    </span>
                    <p className="font-mono text-slate-900 break-all">
                      {truncateMiddle(selectedWallet.quantumPublicSeed, 20, 16)}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <span className="font-medium text-slate-500">
                      Module-LWE Lattice Binding Commitment
                    </span>
                    <p className="font-mono text-slate-900 break-all">
                      {truncateMiddle(selectedWallet.latticeCommitment, 20, 16)}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
                    <span className="font-medium text-slate-500">
                      Stealth Dual-Key View / Spend Anchor
                    </span>
                    <p className="font-mono text-slate-900 break-all">
                      {truncateMiddle(selectedWallet.viewPublicKey, 14, 10)} /{' '}
                      {truncateMiddle(selectedWallet.spendPublicKey, 14, 10)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quantum Guard Security Controls */}
              <div className="border-t border-slate-200 pt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleTogglePolicy(
                        'quantumGuardLock',
                        selectedWallet.securityPolicy.quantumGuardLock
                      )
                    }
                    className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    {selectedWallet.securityPolicy.quantumGuardLock ? (
                      <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Unlock className="w-3.5 h-3.5 text-amber-700" />
                    )}
                    <span>
                      Quantum Guard:{' '}
                      {selectedWallet.securityPolicy.quantumGuardLock ? 'Locked' : 'Standard'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleTogglePolicy(
                        'autoRotateStealth',
                        selectedWallet.securityPolicy.autoRotateStealth
                      )
                    }
                    className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5 text-blue-700" />
                    <span>
                      Auto-Stealth:{' '}
                      {selectedWallet.securityPolicy.autoRotateStealth ? 'Enabled' : 'Manual'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRotateEpoch}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Rotate Quantum Epoch</span>
                </button>
              </div>
            </div>

            {/* New Address Feature: Unlinkable Rotating Stealth Sub-Addresses */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Unlinkable Stealth Receiving Sub-Addresses (slfa1s)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Generate one-time addresses so on-chain observers cannot link payments back to
                    your master balance
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={stealthLabel}
                    onChange={(e) => setStealthLabel(e.target.value)}
                    placeholder="Channel label (optional)"
                    className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateStealth}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Derive Stealth Address</span>
                  </button>
                </div>
              </div>

              {selectedWallet.stealthSubAddresses.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-slate-600">
                    No stealth sub-addresses derived for this vault yet.
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateStealth}
                    className="px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                  >
                    Derive First Stealth Address
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {selectedWallet.stealthSubAddresses.map((sub) => (
                    <div
                      key={sub.stealthAddress}
                      className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{sub.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">Index #{sub.derivationIndex}</span>
                          <span aria-hidden="true">·</span>
                          <span className={sub.used ? 'text-slate-500' : 'text-emerald-700 font-medium'}>
                            {sub.used ? 'Used Once' : 'Fresh Unspent'}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-slate-700 break-all">
                          {sub.stealthAddress}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(sub.stealthAddress)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                        >
                          {copiedValue === sub.stealthAddress ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const other = snapshot.wallets.find((w) => w.id !== selectedWallet.id);
                            if (other) onSendFromWallet(other.id, sub.stealthAddress);
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                        >
                          Test Pay Stealth
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
