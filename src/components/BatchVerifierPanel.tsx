import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Layers, Pickaxe, Plus, ShieldCheck, XCircle } from 'lucide-react';
import type { BatchAggregateProof, ChainSnapshot } from '../../shared/selfa';
import { selfaApi } from '../api/client';
import { formatBytes, formatSlfa, truncateMiddle } from '../utils/format';

interface BatchVerifierPanelProps {
  snapshot: ChainSnapshot;
  onSnapshotUpdate: (snapshot: ChainSnapshot) => void;
}

export const BatchVerifierPanel: React.FC<BatchVerifierPanelProps> = ({
  snapshot,
  onSnapshotUpdate,
}) => {
  const [activeProof, setActiveProof] = useState<BatchAggregateProof | null>(
    snapshot.lastBatchProof
  );
  const [tamperEnabled, setTamperEnabled] = useState(false);
  const [tamperIndex, setTamperIndex] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mempoolCount = snapshot.mempool.length;

  const handleBulkGenerate = async (count: number) => {
    setBusy(`bulk-${count}`);
    setError(null);
    try {
      const res = await selfaApi.generateBulkTransactions(count);
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to synthesize transactions');
    } finally {
      setBusy(null);
    }
  };

  const handleVerifyOnce = async () => {
    setBusy('verify');
    setError(null);
    try {
      const safeIndex =
        tamperEnabled && mempoolCount > 0
          ? Math.min(Math.max(0, tamperIndex), mempoolCount - 1)
          : undefined;
      const res = await selfaApi.verifyMempoolBatch(safeIndex);
      setActiveProof(res.proof);
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch verification failed');
    } finally {
      setBusy(null);
    }
  };

  const handleMineSettledBlock = async () => {
    setBusy('mine');
    setError(null);
    try {
      const res = await selfaApi.mineBlock();
      setActiveProof(res.block.batchProof);
      setTamperEnabled(false);
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to settle batch into block');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Control Header & Batch Synthesis */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl space-y-1.5">
            <h1 className="text-2xl font-bold text-slate-900 [text-wrap:balance]">
              Single-Verification Batch Proof Engine
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Synthesize as many distinct multi-party transactions as needed into the mempool, then
              fold every classical Ed25519 signature and post-quantum WOTS+ proof into one single
              STARK aggregate root verified once across all active validators.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {[10, 50, 100, 250].map((count) => (
              <button
                key={count}
                type="button"
                disabled={busy !== null}
                onClick={() => handleBulkGenerate(count)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{busy === `bulk-${count}` ? `Signing ${count}...` : `+${count} Txs`}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Execution Toolbar: Tamper Simulation + Single Verify + Finalize Block */}
        <div className="border-t border-slate-200 pt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="text-sm text-slate-700">
              Queued in Mempool:{' '}
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {mempoolCount} distinct transactions
              </span>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={tamperEnabled}
                onChange={(e) => setTamperEnabled(e.target.checked)}
                className="rounded border-slate-300 text-red-600 focus:ring-red-600"
              />
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Inject 1-transaction tamper test</span>
            </label>

            {tamperEnabled && mempoolCount > 0 && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-600">
                <span>Tx index:</span>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, mempoolCount - 1)}
                  value={tamperIndex}
                  onChange={(e) => setTamperIndex(Number(e.target.value))}
                  className="w-16 px-2 py-1 text-xs font-mono border border-slate-300 rounded-md"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy !== null || mempoolCount === 0}
              onClick={handleVerifyOnce}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {busy === 'verify'
                  ? 'Executing Single Proof...'
                  : `Verify All ${mempoolCount} Txs in 1 Verification`}
              </span>
            </button>

            <button
              type="button"
              disabled={busy !== null || mempoolCount === 0}
              onClick={handleMineSettledBlock}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
            >
              <Pickaxe className="w-4 h-4" />
              <span>{busy === 'mine' ? 'Settling Block...' : 'Commit Batch to Block'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Single Aggregate Proof Inspection Output */}
      {activeProof ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Aggregate Proof Result · Batch {activeProof.batchId}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {activeProof.txCount} distinct transactions folded at depth{' '}
                  {activeProof.foldingDepth} · Verified in {activeProof.verificationTimeMs} ms
                </p>
              </div>

              <div
                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                  activeProof.verified ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {activeProof.verified ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Single Verification Passed</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    <span>Batch Forgery Rejected</span>
                  </>
                )}
              </div>
            </div>

            {!activeProof.verified && activeProof.failedReason && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-xs text-red-800 font-medium">
                Rejection Cause: {activeProof.failedReason}
              </div>
            )}

            {/* Compression & Scaling Comparison */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-xs text-slate-500">Individual Proofs Total</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {formatBytes(activeProof.individualBytesTotal)}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {activeProof.txCount} separate checks
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-xs text-slate-500">Single Folded Proof</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-blue-700">
                  {formatBytes(activeProof.singleProofBytes)}
                </p>
                <p className="text-xs text-slate-500">1 root check</p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-xs text-slate-500">Space Compression</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-emerald-700">
                  {activeProof.compressionRatio}x
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {activeProof.verificationTimeMs} ms compute
                </p>
              </div>
            </div>

            {/* Cryptographic Roots */}
            <div className="space-y-3 text-xs">
              <div className="flex flex-col gap-1 border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-500">
                  Folded Quantum STARK Root (FRI-SHA3-512)
                </span>
                <code className="font-mono text-slate-900 break-all">
                  {activeProof.foldedQuantumStarkRoot}
                </code>
              </div>
              <div className="flex flex-col gap-1 border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-500">
                  Folded Classical Ed25519 Transcript
                </span>
                <code className="font-mono text-slate-900 break-all">
                  {activeProof.foldedClassicalTranscript}
                </code>
              </div>
              <div className="flex flex-col gap-1 border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-500">Binary Merkle Transaction Root</span>
                <code className="font-mono text-slate-900 break-all">{activeProof.merkleRoot}</code>
              </div>
              <div className="flex flex-col gap-1 border-t border-slate-100 pt-3">
                <span className="font-medium text-slate-500">Ledger State Transition Root</span>
                <code className="font-mono text-slate-900 break-all">
                  {activeProof.stateTransitionRoot}
                </code>
              </div>
            </div>
          </div>

          {/* Right Column: Decentralized Node Consensus Votes on the Single Proof */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-semibold text-slate-900">
                Decentralized Validator Votes
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Independent nodes verifying the single root commitment
              </p>
            </div>

            {activeProof.nodeConsensusVotes.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                Run single verification on active mempool transactions to inspect node votes.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeProof.nodeConsensusVotes.map((vote) => (
                  <div
                    key={vote.nodeId}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">{vote.nodeName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {vote.region} · {vote.latencyMs}ms · Root{' '}
                        <span className="font-mono">{vote.rootMatch}</span>
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        vote.approved ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {vote.approved ? 'Approved' : 'Rejected'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Layers className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="text-sm font-medium text-slate-700">No batch verification run yet</p>
          <p className="text-xs text-slate-500">
            Add transactions to the mempool and click Verify All in 1 Verification.
          </p>
        </div>
      )}

      {/* Mempool Preview Table */}
      {mempoolCount > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">
              Queued Mempool Transactions ({mempoolCount})
            </h3>
            <span className="text-xs text-slate-500">
              Showing up to 25 most recent transactions
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4">Index</th>
                  <th className="py-2.5 px-4">Transaction ID</th>
                  <th className="py-2.5 px-4">From</th>
                  <th className="py-2.5 px-4">To</th>
                  <th className="py-2.5 px-4">Proof Mode</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {snapshot.mempool.slice(0, 25).map((tx, idx) => (
                  <tr key={tx.txId} className="hover:bg-slate-50 h-10">
                    <td className="py-2 px-4 font-mono tabular-nums text-slate-500">#{idx}</td>
                    <td className="py-2 px-4 font-mono text-slate-900">
                      {truncateMiddle(tx.txId, 10, 6)}
                    </td>
                    <td className="py-2 px-4 font-mono text-slate-600">
                      {truncateMiddle(tx.fromAddress, 9, 5)}
                    </td>
                    <td className="py-2 px-4 font-mono text-slate-600">
                      {truncateMiddle(tx.toAddress, 9, 5)}
                    </td>
                    <td className="py-2 px-4 text-slate-600">
                      {tx.stealthEphemeralTag ? 'Stealth + Dual PQ' : 'Ed25519 + WOTS+'}
                    </td>
                    <td className="py-2 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatSlfa(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
