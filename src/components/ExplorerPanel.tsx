import React, { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import type { ChainSnapshot, QselfBlock, QselfTransaction } from '../../shared/qself';
import { formatBytes, formatQslf, formatTimeAgo, truncateMiddle } from '../utils/format';

interface ExplorerPanelProps {
  snapshot: ChainSnapshot;
}

export const ExplorerPanel: React.FC<ExplorerPanelProps> = ({ snapshot }) => {
  const [query, setQuery] = useState('');
  const [selectedBlockHeight, setSelectedBlockHeight] = useState<number>(
    snapshot.blocks[0]?.height ?? 0
  );
  const [selectedTx, setSelectedTx] = useState<QselfTransaction | null>(
    snapshot.blocks[0]?.transactions[0] ?? snapshot.mempool[0] ?? null
  );

  const allTransactions = useMemo(() => {
    const confirmed = snapshot.blocks.flatMap((b) => b.transactions);
    return [...snapshot.mempool, ...confirmed];
  }, [snapshot.blocks, snapshot.mempool]);

  const filteredTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allTransactions.slice(0, 40);
    return allTransactions
      .filter(
        (tx) =>
          tx.txId.toLowerCase().includes(q) ||
          tx.fromAddress.toLowerCase().includes(q) ||
          tx.toAddress.toLowerCase().includes(q) ||
          tx.memo.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [allTransactions, query]);

  const selectedBlock: QselfBlock | undefined =
    snapshot.blocks.find((b) => b.height === selectedBlockHeight) ?? snapshot.blocks[0];

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by transaction ID, qslf1 address, stealth address, or memo..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {snapshot.blocks.length} blocks · {allTransactions.length} total transactions indexed
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Confirmed Blocks</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {snapshot.blocks.map((block) => {
              const isSelected = block.height === selectedBlock?.height;
              return (
                <button
                  key={block.height}
                  type="button"
                  onClick={() => setSelectedBlockHeight(block.height)}
                  className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-mono font-bold tabular-nums text-slate-900">
                      Block #{block.height}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {block.transactions.length} Txs · {formatTimeAgo(block.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-mono text-slate-500 truncate">
                    Hash {truncateMiddle(block.hash, 14, 10)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {selectedBlock && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                  Block #{selectedBlock.height}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Mined {new Date(selectedBlock.timestamp).toLocaleString()} · Nonce{' '}
                  {selectedBlock.nonce} · {selectedBlock.hashAttempts.toLocaleString()} SHA3-256
                  attempts ({selectedBlock.miningDurationMs} ms)
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>qPoW + STARK Verified</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500">Quantum PoW Block Hash (SHA3-256)</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">{selectedBlock.hash}</p>
              </div>
              <div>
                <span className="text-slate-500">Previous Block Hash</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedBlock.previousHash}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Miner Address</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedBlock.minerAddress}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Block Reward + Fees</span>
                <p className="font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                  {selectedBlock.blockReward} QSLF + {selectedBlock.totalFees} QSLF
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">
                  Folded Quantum STARK Root ({formatBytes(selectedBlock.batchProof.singleProofBytes)})
                </span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedBlock.batchProof.foldedQuantumStarkRoot}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">Transaction Ledger</h2>
          </div>
          {filteredTransactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No transactions match your search filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4">Tx ID</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Recipient</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredTransactions.map((tx) => {
                    const isSelected = tx.txId === selectedTx?.txId;
                    return (
                      <tr
                        key={tx.txId}
                        onClick={() => setSelectedTx(tx)}
                        className={`cursor-pointer h-10 transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 px-4 font-mono text-slate-900">
                          {truncateMiddle(tx.txId, 9, 6)}
                        </td>
                        <td className="py-2 px-4">
                          <span
                            className={`font-medium ${
                              tx.status === 'confirmed' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {tx.status === 'confirmed'
                              ? `Block #${tx.blockHeight}`
                              : 'Mempool'}
                          </span>
                        </td>
                        <td className="py-2 px-4 font-mono text-slate-600">
                          {truncateMiddle(tx.toAddress, 10, 5)}
                        </td>
                        <td className="py-2 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatQslf(tx.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-slate-900 border-b border-slate-200 pb-3">
            Pure-Quantum Proof Inspector
          </h3>
          {!selectedTx ? (
            <p className="text-sm text-slate-500">Select a transaction row to inspect its proofs.</p>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-500">Algorithm Suite</span>
                <p className="font-mono font-semibold text-slate-900 mt-0.5">
                  {selectedTx.quantumProof.algorithm}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Transaction Hash (SHA3-256)</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">{selectedTx.txId}</p>
              </div>
              <div>
                <span className="text-slate-500">Canonical Payload Digest (SHA3-512)</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedTx.payloadDigest}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Post-Quantum WOTS+ Commitment Root</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedTx.quantumProof.commitmentRoot}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Module-LWE Lattice Challenge Response</span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedTx.quantumProof.latticeChallengeResponse}
                </p>
              </div>
              <div>
                <span className="text-slate-500">
                  WOTS+ Signature Chain Sample (Segment 1 of 16)
                </span>
                <p className="font-mono text-slate-900 break-all mt-0.5">
                  {selectedTx.quantumProof.wotsSignatureSegments[0]}
                </p>
              </div>
              {selectedTx.stealthEphemeralTag && (
                <div>
                  <span className="text-slate-500">Stealth Ephemeral Public Tag</span>
                  <p className="font-mono text-blue-700 break-all mt-0.5">
                    {selectedTx.stealthEphemeralTag}
                  </p>
                </div>
              )}
              <div>
                <span className="text-slate-500">Memo</span>
                <p className="text-slate-900 mt-0.5">{selectedTx.memo}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
