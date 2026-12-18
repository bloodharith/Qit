import React from 'react';
import { ArrowRight, CheckCircle2, Layers, Pickaxe, ShieldCheck } from 'lucide-react';
import type { ChainSnapshot } from '../../shared/qself';
import { formatBytes, formatQslf, formatTimeAgo, truncateMiddle } from '../utils/format';

interface OverviewPanelProps {
  snapshot: ChainSnapshot;
  busyAction: string | null;
  onNavigate: (tab: 'overview' | 'wallets' | 'batch' | 'explorer' | 'nodes') => void;
  onMineBlock: () => void;
  onVerifyBatch: () => void;
  onOpenSend: () => void;
}

export const OverviewPanel: React.FC<OverviewPanelProps> = ({
  snapshot,
  busyAction,
  onNavigate,
  onMineBlock,
  onVerifyBatch,
  onOpenSend,
}) => {
  const { metrics, blocks, mempool, lastBatchProof } = snapshot;

  return (
    <div className="space-y-8">
      {/* Hero Protocol Brief & Primary Focal Anchor */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-blue-700 tracking-wide">
              100% Pure Post-Quantum Ledger · Zero Classical ECDSA/Ed25519 · 21,000,000 QSLF Cap
            </p>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              Pure quantum-proof money with single-pass batch verification.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              Qself generates pure post-quantum keys from 384-bit entropy using WOTS+ SHA3-512 hash
              chains and Module-LWE lattice commitments, folding unlimited distinct transactions into
              one STARK proof mined via SHA3-256 Quantum Proof-of-Work.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenSend}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Create Quantum Transaction</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('batch')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Open Batch Verifier</span>
            </button>
            <button
              type="button"
              onClick={onMineBlock}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <Pickaxe className="w-4 h-4" />
              <span>
                {busyAction === 'mine'
                  ? 'Mining qPoW Block...'
                  : `Mine Block #${metrics.chainHeight + 1}`}
              </span>
            </button>
          </div>
        </div>

        {/* Pure Quantum Single-Verification & Mining Pipeline Diagram */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <span className="text-xs font-semibold text-slate-900">
              Pure-Quantum STARK + qPoW Pipeline
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {metrics.securityBitsPostQuantum}-bit Post-Quantum Only
            </span>
          </div>

          <svg
            viewBox="0 0 420 210"
            className="w-full h-auto my-3"
            role="img"
            aria-label="Diagram showing N pure-quantum WOTS+ and Module-LWE transactions folded into 1 STARK root and sealed with SHA3-256 Quantum PoW"
          >
            <rect x="8" y="14" width="122" height="44" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
            <text x="18" y="33" fontSize="10" fontWeight="600" fill="#0F172A">
              Tx #1 (qslf1q...)
            </text>
            <text x="18" y="48" fontSize="9" fill="#475569" fontFamily="monospace">
              WOTS+ SHA3-512
            </text>

            <rect x="8" y="72" width="122" height="44" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
            <text x="18" y="91" fontSize="10" fontWeight="600" fill="#0F172A">
              Tx #2 (qslf1s...)
            </text>
            <text x="18" y="106" fontSize="9" fill="#475569" fontFamily="monospace">
              Stealth + MLWE
            </text>

            <rect x="8" y="130" width="122" height="44" rx="6" fill="#FFFFFF" stroke="#CBD5E1" />
            <text x="18" y="149" fontSize="10" fontWeight="600" fill="#0F172A">
              Tx #N (Any Count)
            </text>
            <text x="18" y="164" fontSize="9" fill="#475569" fontFamily="monospace">
              Pure PQ Proof
            </text>

            <path d="M130 36 L172 95" stroke="#94A3B8" strokeWidth="1.5" fill="none" />
            <path d="M130 94 L172 95" stroke="#94A3B8" strokeWidth="1.5" fill="none" />
            <path d="M130 152 L172 95" stroke="#94A3B8" strokeWidth="1.5" fill="none" />

            <rect
              x="172"
              y="54"
              width="118"
              height="82"
              rx="8"
              fill="#EFF6FF"
              stroke="#1D4ED8"
              strokeWidth="1.5"
            />
            <text x="231" y="80" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1E3A8A">
              STARK Folder
            </text>
            <text x="231" y="98" textAnchor="middle" fontSize="9" fill="#1D4ED8" fontFamily="monospace">
              1 Verification
            </text>
            <text x="231" y="114" textAnchor="middle" fontSize="9" fill="#334155">
              For All N Txs
            </text>

            <path d="M290 95 L324 95" stroke="#1D4ED8" strokeWidth="1.75" fill="none" />
            <polygon points="322,90 330,95 322,100" fill="#1D4ED8" />

            <rect
              x="330"
              y="50"
              width="82"
              height="90"
              rx="8"
              fill="#FFFFFF"
              stroke="#16A34A"
              strokeWidth="1.5"
            />
            <text x="371" y="79" textAnchor="middle" fontSize="10" fontWeight="700" fill="#166534">
              qPoW Mine
            </text>
            <text x="371" y="96" textAnchor="middle" fontSize="8.5" fill="#15803D" fontFamily="monospace">
              SHA3-256
            </text>
            <text x="371" y="114" textAnchor="middle" fontSize="8.5" fill="#475569">
              {metrics.activeNodesCount}/{metrics.totalNodesCount} Nodes
            </text>

            <text x="210" y="198" textAnchor="middle" fontSize="9.5" fill="#64748B">
              Zero classical keys · Unlimited txs verified once · SHA3-256 PoW sealed
            </text>
          </svg>

          <div className="flex items-center justify-between text-xs text-slate-600 border-t border-slate-200 pt-3">
            <span>Last Proof Compression</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {lastBatchProof ? `${lastBatchProof.compressionRatio}x smaller` : '1.00x'}
            </span>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Ledger Height</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            #{metrics.chainHeight}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Reward {metrics.currentBlockReward} QSLF · {metrics.currentDifficultyBits}-bit qPoW
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Circulating Supply</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.circulatingSupply.toLocaleString('en-US')} QSLF
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Hard cap {metrics.maxSupply.toLocaleString('en-US')} QSLF
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Mempool Queue</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.mempoolCount} Pending
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {metrics.totalTransactionsVerified} total verified on-chain
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Decentralized Validators</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.activeNodesCount} / {metrics.totalNodesCount} Active
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Avg proof compression {metrics.averageProofCompression}x
          </p>
        </div>
      </section>

      {/* Mempool Action Bar + Recent Blocks Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Pending Mempool Queue</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pure-quantum transactions awaiting single-proof verification &amp; qPoW mining
              </p>
            </div>
            <button
              type="button"
              onClick={onVerifyBatch}
              disabled={busyAction !== null || mempool.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{busyAction === 'verify' ? 'Verifying...' : 'Verify Batch Once'}</span>
            </button>
          </div>

          {mempool.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-600">
                Mempool is clear. All pure-quantum transactions have been mined and settled.
              </p>
              <button
                type="button"
                onClick={onOpenSend}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                Create Transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {mempool.slice(0, 6).map((tx) => (
                <div
                  key={tx.txId}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-900">
                        {truncateMiddle(tx.txId, 8, 6)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 font-medium">Mempool</span>
                      {tx.stealthEphemeralTag && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-700 font-medium">Stealth</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs font-mono text-slate-500 truncate">
                      {truncateMiddle(tx.fromAddress, 10, 6)} → {truncateMiddle(tx.toAddress, 10, 6)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                      {formatQslf(tx.amount)}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      Fee {tx.fee} QSLF
                    </p>
                  </div>
                </div>
              ))}
              {mempool.length > 6 && (
                <div className="px-5 py-3 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
                  <span>Showing 6 of {mempool.length} queued transactions</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('batch')}
                    className="font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    Verify all {mempool.length} in 1 pass →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Mined Blocks</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Each block commits 1 STARK batch root sealed with SHA3-256 Quantum PoW
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explorer')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Full Explorer →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {blocks.slice(0, 5).map((block) => (
              <div
                key={block.height}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">
                      Block #{block.height}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatTimeAgo(block.timestamp)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>qPoW Verified</span>
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-500 truncate">
                    Nonce {block.nonce} · {block.hashAttempts.toLocaleString()} hashes · Root{' '}
                    {truncateMiddle(block.batchProof.foldedQuantumStarkRoot, 10, 6)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                    {block.transactions.length} Txs
                  </p>
                  <p className="text-xs font-mono tabular-nums text-slate-500">
                    {block.transactions.length > 0
                      ? `${formatBytes(block.batchProof.singleProofBytes)} proof`
                      : 'Genesis'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
