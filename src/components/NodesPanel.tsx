import React, { useState } from 'react';
import { Pickaxe, Plus, Power, RotateCcw } from 'lucide-react';
import type { ChainSnapshot, QselfBlock } from '../../shared/qself';
import { qselfApi } from '../api/client';
import { formatQslf, truncateMiddle } from '../utils/format';

interface NodesPanelProps {
  snapshot: ChainSnapshot;
  onSnapshotUpdate: (snapshot: ChainSnapshot) => void;
}

export const NodesPanel: React.FC<NodesPanelProps> = ({ snapshot, onSnapshotUpdate }) => {
  const [minerWalletId, setMinerWalletId] = useState(
    snapshot.wallets.find((w) => w.label === 'Validator Reserve')?.id ??
      snapshot.wallets[0]?.id ??
      ''
  );
  const [difficultyBits, setDifficultyBits] = useState(12);
  const [lastMinedBlock, setLastMinedBlock] = useState<QselfBlock | null>(
    snapshot.blocks[0] ?? null
  );
  const [nodeName, setNodeName] = useState('');
  const [nodeRegion, setNodeRegion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMine = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await qselfApi.mineBlock(minerWalletId, difficultyBits);
      setLastMinedBlock(res.block);
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mining failed');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleNode = async (nodeId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await qselfApi.toggleNode(nodeId);
      onSnapshotUpdate(res.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle node');
    } finally {
      setBusy(false);
    }
  };

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await qselfApi.addNode(nodeName, nodeRegion);
      onSnapshotUpdate(res.snapshot);
      setNodeName('');
      setNodeRegion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register node');
    } finally {
      setBusy(false);
    }
  };

  const handleResetChain = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await qselfApi.resetChain();
      onSnapshotUpdate(res.snapshot);
      setLastMinedBlock(res.snapshot.blocks[0] ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset chain');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Interactive Quantum Proof-of-Work Mining Workbench */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <form
          onSubmit={handleMine}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Quantum Proof-of-Work (qPoW) Miner
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Executes a real SHA3-256 Keccak nonce search to seal the single STARK batch proof and
              earn {snapshot.metrics.currentBlockReward} QSLF + mempool fees.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="miner-wallet">
              Miner Reward Wallet
            </label>
            <select
              id="miner-wallet"
              value={minerWalletId}
              onChange={(e) => setMinerWalletId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {snapshot.wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label} ({formatQslf(w.balance)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="pow-diff">
              Target SHA3-256 Difficulty
            </label>
            <select
              id="pow-diff"
              value={difficultyBits}
              onChange={(e) => setDifficultyBits(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value={8}>8-bit target (prefix 00 · ~256 hashes)</option>
              <option value={12}>12-bit target (prefix 000 · ~4,096 hashes)</option>
              <option value={16}>16-bit target (prefix 0000 · ~65,536 hashes)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Pickaxe className="w-4 h-4" />
            <span>
              {busy
                ? 'Searching SHA3-256 Nonce...'
                : `Mine Block #${snapshot.metrics.chainHeight + 1} (${snapshot.mempool.length} pending txs)`}
            </span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Latest Mined qPoW Output</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Block #{lastMinedBlock?.height ?? 0}
            </span>
          </div>

          {lastMinedBlock ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <span className="text-slate-500">Winning Nonce</span>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {lastMinedBlock.nonce.toLocaleString()}
                </p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <span className="text-slate-500">SHA3-256 Attempts &amp; Speed</span>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {lastMinedBlock.hashAttempts.toLocaleString()} ({lastMinedBlock.miningDurationMs}{' '}
                  ms)
                </p>
              </div>
              <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <span className="text-slate-500">Winning qPoW Header Hash</span>
                <p className="mt-1 font-mono text-slate-900 break-all">{lastMinedBlock.hash}</p>
              </div>
              <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <span className="text-slate-500">Committed Single STARK Batch Root</span>
                <p className="mt-1 font-mono text-slate-900 break-all">
                  {truncateMiddle(lastMinedBlock.batchProof.foldedQuantumStarkRoot, 26, 20)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No blocks mined yet.</p>
          )}
        </div>
      </section>

      {/* Plain-Language Architecture & Mining Explanation */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            How Qself Pure-Quantum Cryptography &amp; Mining Work
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Step-by-step lifecycle from pure quantum key generation to single-verification batching
            and SHA3-256 Proof-of-Work finality.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 border-t border-slate-200 pt-5 text-sm">
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">01. Pure Quantum Keygen</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every wallet starts from 384 bits of CSPRNG entropy and derives a WOTS+ SHA3-512
              hash-chain tree plus a Module-LWE-1024 lattice anchor. Zero RSA, ECDSA, or Ed25519
              keys are generated, neutralizing Shor&apos;s algorithm completely.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">02. 1-Pass Batch Verification</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Instead of nodes checking 1,000 individual signatures one by one, Qself folds every
              transaction&apos;s WOTS+ root and Module-LWE response into a single FRI-SHA3-512 STARK
              root. Validators verify all transactions with one single root check.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">03. SHA3-256 qPoW Mining</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Miners bundle the single STARK batch root, previous block hash, and height, then
              search for a nonce whose SHA3-256 hash meets the leading-zero bit target. Keccak
              sponges preserve 128+ bit security even against Grover&apos;s quantum search.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900">04. Rewards &amp; Finality</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              The winning miner earns 50 QSLF (halving every 210,000 blocks toward the 21,000,000
              QSLF cap) plus transaction fees. Active decentralized nodes cross-check the single
              STARK root and finalize the block across the mesh.
            </p>
          </div>
        </div>
      </section>

      {/* Decentralized Validator Network Table & Add Node */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Decentralized Validator Mesh
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Independent nodes syncing ledger height and verifying folded STARK roots
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetChain}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Genesis Ledger</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Validator Node</th>
                  <th className="py-2.5 px-4">Region</th>
                  <th className="py-2.5 px-4">State</th>
                  <th className="py-2.5 px-4 text-right">Height</th>
                  <th className="py-2.5 px-4 text-right">Latency</th>
                  <th className="py-2.5 px-5 text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {snapshot.nodes.map((node) => (
                  <tr key={node.id} className="hover:bg-slate-50 h-12">
                    <td className="py-2 px-5">
                      <p className="font-semibold text-slate-900">{node.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        Root {node.lastVerifiedRoot || 'genesis'}
                      </p>
                    </td>
                    <td className="py-2 px-4 text-slate-600">{node.region}</td>
                    <td className="py-2 px-4">
                      <span
                        className={`font-semibold ${
                          node.active ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {node.active ? 'Active' : 'Offline'}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-900">
                      #{node.height}
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600">
                      {node.latencyMs} ms
                    </td>
                    <td className="py-2 px-5 text-right">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleNode(node.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        <Power className="w-3 h-3" />
                        <span>{node.active ? 'Pause' : 'Resume'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form
          onSubmit={handleAddNode}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <h3 className="text-base font-semibold text-slate-900">Join Validator Network</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Spin up an additional independent node in the consensus quorum
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="node-name">
              Node Identifier
            </label>
            <input
              id="node-name"
              type="text"
              value={nodeName}
              onChange={(e) => setNodeName(e.target.value)}
              placeholder="e.g. Frankfurt-PQ-06"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700" htmlFor="node-region">
              Jurisdiction / Region
            </label>
            <input
              id="node-region"
              type="text"
              value={nodeRegion}
              onChange={(e) => setNodeRegion(e.target.value)}
              placeholder="e.g. Europe West"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Register Validator Node</span>
          </button>
        </form>
      </div>

      {/* Qself vs Legacy Bitcoin Specification Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Qself Pure-Quantum Protocol vs Legacy Bitcoin
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">Protocol Dimension</th>
                <th className="py-3 px-6">Legacy Bitcoin</th>
                <th className="py-3 px-6">Qself Protocol (QSLF)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Key &amp; Signature Math</td>
                <td className="py-3.5 px-6 text-slate-600">
                  ECDSA secp256k1 / Schnorr (vulnerable to Shor&apos;s quantum algorithm)
                </td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  100% Pure Post-Quantum: WOTS+ SHA3-512 + Module-LWE-1024 (zero classical keys)
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Batch Verification</td>
                <td className="py-3.5 px-6 text-slate-600">
                  Linear O(N) verification of every individual transaction signature
                </td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  Single-Pass Recursive STARK Aggregate Root O(log N) for unlimited N transactions
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Address Architecture</td>
                <td className="py-3.5 px-6 text-slate-600">
                  Static transparent addresses (bc1q...) linkable across history
                </td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  Bech32m Pure-PQ (qslf1q / qslf1m) + One-Time Unlinkable Stealth Channels (qslf1s)
                </td>
              </tr>
              <tr>
                <td className="py-3.5 px-6 font-medium text-slate-900">Mining Consensus</td>
                <td className="py-3.5 px-6 text-slate-600">Double-SHA-256 PoW, 10m blocks</td>
                <td className="py-3.5 px-6 text-slate-900 font-medium">
                  SHA3-256 Keccak qPoW over STARK Batch Root · 21,000,000 QSLF cap · 12s finality
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
