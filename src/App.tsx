import { useCallback, useEffect, useState } from 'react';
import type { ChainSnapshot } from '../shared/selfa';
import { selfaApi } from './api/client';
import { BatchVerifierPanel } from './components/BatchVerifierPanel';
import { ExplorerPanel } from './components/ExplorerPanel';
import { NodesPanel } from './components/NodesPanel';
import { OverviewPanel } from './components/OverviewPanel';
import { SendModal } from './components/SendModal';
import { WalletsPanel } from './components/WalletsPanel';

type ActiveTab = 'overview' | 'wallets' | 'batch' | 'explorer' | 'nodes';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'wallets', label: 'Wallets' },
  { id: 'batch', label: 'Batch Verifier' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'nodes', label: 'Network' },
];

export default function App() {
  const [snapshot, setSnapshot] = useState<ChainSnapshot | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [sendPresetFrom, setSendPresetFrom] = useState<string | undefined>(undefined);
  const [sendPresetTo, setSendPresetTo] = useState<string | undefined>(undefined);

  const loadChain = useCallback(async () => {
    setError(null);
    try {
      const data = await selfaApi.getChain();
      setSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to SelfA node');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChain();
  }, [loadChain]);

  const handleOpenSend = (fromWalletId?: string, toAddress?: string) => {
    setSendPresetFrom(fromWalletId);
    setSendPresetTo(toAddress);
    setSendModalOpen(true);
  };

  const handleQuickMine = async () => {
    setBusyAction('mine');
    setError(null);
    try {
      const res = await selfaApi.mineBlock();
      setSnapshot(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mining failed');
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickVerify = async () => {
    setBusyAction('verify');
    setError(null);
    try {
      const res = await selfaApi.verifyMempoolBatch();
      setSnapshot(res.snapshot);
      setActiveTab('batch');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            SelfA
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    isActive
                      ? 'text-slate-900 border-blue-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleOpenSend()}
              disabled={!snapshot}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              Send SLFA
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  isActive
                    ? 'text-slate-900 border-blue-700'
                    : 'text-slate-600 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadChain}
              className="text-xs font-semibold underline shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading || !snapshot ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-64 bg-white border border-slate-200 rounded-xl" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="h-28 bg-white border border-slate-200 rounded-xl" />
              <div className="h-28 bg-white border border-slate-200 rounded-xl" />
              <div className="h-28 bg-white border border-slate-200 rounded-xl" />
              <div className="h-28 bg-white border border-slate-200 rounded-xl" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewPanel
                snapshot={snapshot}
                busyAction={busyAction}
                onNavigate={setActiveTab}
                onMineBlock={handleQuickMine}
                onVerifyBatch={handleQuickVerify}
                onOpenSend={() => handleOpenSend()}
              />
            )}
            {activeTab === 'wallets' && (
              <WalletsPanel
                snapshot={snapshot}
                onSnapshotUpdate={setSnapshot}
                onSendFromWallet={(walletId, presetTo) => handleOpenSend(walletId, presetTo)}
              />
            )}
            {activeTab === 'batch' && (
              <BatchVerifierPanel snapshot={snapshot} onSnapshotUpdate={setSnapshot} />
            )}
            {activeTab === 'explorer' && <ExplorerPanel snapshot={snapshot} />}
            {activeTab === 'nodes' && (
              <NodesPanel snapshot={snapshot} onSnapshotUpdate={setSnapshot} />
            )}
          </>
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>SelfA Protocol · Quantum-Hybrid Value Transfer Ledger</span>
          <span>Ed25519 + WOTS+ SHA3-512 + Single-Pass STARK Folding</span>
        </div>
      </footer>

      {snapshot && (
        <SendModal
          open={sendModalOpen}
          snapshot={snapshot}
          initialFromWalletId={sendPresetFrom}
          initialToAddress={sendPresetTo}
          onClose={() => setSendModalOpen(false)}
          onSnapshotUpdate={setSnapshot}
        />
      )}
    </div>
  );
}
